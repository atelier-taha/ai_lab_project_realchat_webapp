from fastapi.testclient import TestClient


def _register_user(
    client: TestClient,
    *,
    name: str,
    email: str,
    password: str = "secret123",
    role: str = "user",
) -> tuple[dict, str, dict[str, str]]:
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password, "role": role},
    )
    assert res.status_code == 201
    data = res.json()
    token = data["access_token"]
    return data["user"], token, {"Authorization": f"Bearer {token}"}


def test_message_ordering_and_pagination(client: TestClient) -> None:
    _, _, zara_headers = _register_user(client, name="Zara", email="zara@hearth.edu")
    ch_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "capstone-general", "type": "public"},
    )
    assert ch_res.status_code == 201
    channel_id = ch_res.json()["id"]

    sent_ids: list[int] = []
    for i in range(1, 6):
        msg_res = client.post(
            f"/api/channels/{channel_id}/messages",
            headers=zara_headers,
            json={"text": f"Message {i}"},
        )
        assert msg_res.status_code == 201
        sent_ids.append(msg_res.json()["id"])

    assert sent_ids == sorted(sent_ids)

    # Latest 2 messages (4, 5)
    page1 = client.get(
        f"/api/channels/{channel_id}/messages?limit=2", headers=zara_headers
    ).json()
    assert page1["has_more"] is True
    assert [m["text"] for m in page1["messages"]] == ["Message 4", "Message 5"]

    # Older page using before_id (2, 3)
    oldest_in_page1 = page1["messages"][0]["id"]
    page2 = client.get(
        f"/api/channels/{channel_id}/messages?before_id={oldest_in_page1}&limit=2",
        headers=zara_headers,
    ).json()
    assert page2["has_more"] is True
    assert [m["text"] for m in page2["messages"]] == ["Message 2", "Message 3"]

    # Final oldest page (1)
    oldest_in_page2 = page2["messages"][0]["id"]
    page3 = client.get(
        f"/api/channels/{channel_id}/messages?before_id={oldest_in_page2}&limit=2",
        headers=zara_headers,
    ).json()
    assert page3["has_more"] is False
    assert [m["text"] for m in page3["messages"]] == ["Message 1"]


def test_room_isolation_over_websocket(client: TestClient) -> None:
    _, zara_token, zara_headers = _register_user(client, name="Zara", email="zara@hearth.edu")
    ali, ali_token, _ = _register_user(client, name="Ali", email="ali@hearth.edu")
    _, bilal_token, _ = _register_user(client, name="Bilal", email="bilal@hearth.edu")

    # Private room with Zara and Ali only (Bilal is excluded)
    priv_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "secret-room", "type": "private", "member_ids": [ali["id"]]},
    )
    assert priv_res.status_code == 201
    private_id = priv_res.json()["id"]

    # Public room everyone can see
    pub_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "public-room", "type": "public"},
    )
    public_id = pub_res.json()["id"]

    with client.websocket_connect(f"/ws?token={zara_token}") as ws_zara:
        assert ws_zara.receive_json()["type"] == "presence.snapshot"
        with client.websocket_connect(f"/ws?token={ali_token}") as ws_ali:
            # Drain initial presence events on both sockets
            assert ws_ali.receive_json()["type"] == "presence.snapshot"
            assert ws_zara.receive_json()["type"] == "presence.update"

            with client.websocket_connect(f"/ws?token={bilal_token}") as ws_bilal:
                assert ws_bilal.receive_json()["type"] == "presence.snapshot"
                assert ws_zara.receive_json()["type"] == "presence.update"
                assert ws_ali.receive_json()["type"] == "presence.update"

                # Zara sends to private room -> Ali receives it
                ws_zara.send_json(
                    {"type": "message.send", "channel_id": private_id, "text": "Top secret", "client_id": "c1"}
                )
                zara_evt = ws_zara.receive_json()
                ali_evt = ws_ali.receive_json()
                assert zara_evt["type"] == "message.new"
                assert ali_evt["type"] == "message.new"
                assert ali_evt["message"]["text"] == "Top secret"

                # Bilal tries to send to private room -> gets error
                ws_bilal.send_json(
                    {"type": "message.send", "channel_id": private_id, "text": "Intruder", "client_id": "c2"}
                )
                err_evt = ws_bilal.receive_json()
                assert err_evt["type"] == "error"

                # Zara sends to public room -> Bilal's next message is the public one (never got Top secret)
                ws_zara.send_json(
                    {"type": "message.send", "channel_id": public_id, "text": "Public hello", "client_id": "c3"}
                )
                bilal_evt = ws_bilal.receive_json()
                assert bilal_evt["type"] == "message.new"
                assert bilal_evt["message"]["text"] == "Public hello"


def test_reconnect_catchup_after_id(client: TestClient) -> None:
    _, zara_token, zara_headers = _register_user(client, name="Zara", email="zara@hearth.edu")
    _, ali_token, ali_headers = _register_user(client, name="Ali", email="ali@hearth.edu")

    ch_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "general", "type": "public"},
    )
    channel_id = ch_res.json()["id"]

    # First message while Ali is connected
    with client.websocket_connect(f"/ws?token={ali_token}") as ws_ali:
        assert ws_ali.receive_json()["type"] == "presence.snapshot"
        ws_ali.send_json({"type": "message.send", "channel_id": channel_id, "text": "First"})
        first_msg = ws_ali.receive_json()["message"]
        last_seen_id = first_msg["id"]

    # Ali is now offline; Zara sends two more messages
    with client.websocket_connect(f"/ws?token={zara_token}") as ws_zara:
        assert ws_zara.receive_json()["type"] == "presence.snapshot"
        ws_zara.send_json({"type": "message.send", "channel_id": channel_id, "text": "Missed 1"})
        m2 = ws_zara.receive_json()["message"]
        ws_zara.send_json({"type": "message.send", "channel_id": channel_id, "text": "Missed 2"})
        m3 = ws_zara.receive_json()["message"]

    # Ali reconnects and requests missed messages after last_seen_id
    catchup = client.get(
        f"/api/channels/{channel_id}/messages?after_id={last_seen_id}",
        headers=ali_headers,
    )
    assert catchup.status_code == 200
    missed = catchup.json()["messages"]
    assert [m["id"] for m in missed] == [m2["id"], m3["id"]]
    assert [m["text"] for m in missed] == ["Missed 1", "Missed 2"]


def test_edit_and_delete_broadcast_live(client: TestClient) -> None:
    _, zara_token, zara_headers = _register_user(client, name="Zara", email="zara@hearth.edu")
    _, ali_token, _ = _register_user(client, name="Ali", email="ali@hearth.edu")

    ch_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "general", "type": "public"},
    )
    channel_id = ch_res.json()["id"]

    with client.websocket_connect(f"/ws?token={zara_token}") as ws_zara:
        assert ws_zara.receive_json()["type"] == "presence.snapshot"
        with client.websocket_connect(f"/ws?token={ali_token}") as ws_ali:
            assert ws_ali.receive_json()["type"] == "presence.snapshot"
            assert ws_zara.receive_json()["type"] == "presence.update"

            ws_zara.send_json({"type": "message.send", "channel_id": channel_id, "text": "Typo text"})
            created_zara = ws_zara.receive_json()["message"]
            ws_ali.receive_json()

            # Ali cannot edit Zara's message
            ws_ali.send_json(
                {"type": "message.edit", "message_id": created_zara["id"], "text": "Hijack"}
            )
            assert ws_ali.receive_json()["type"] == "error"

            # Zara edits her message -> broadcast to Ali
            ws_zara.send_json(
                {"type": "message.edit", "message_id": created_zara["id"], "text": "Fixed text"}
            )
            edit_zara = ws_zara.receive_json()
            edit_ali = ws_ali.receive_json()
            assert edit_zara["type"] == "message.updated"
            assert edit_ali["message"]["text"] == "Fixed text"
            assert edit_ali["message"]["edited"] is True

            # Zara deletes her message -> broadcast to Ali
            ws_zara.send_json({"type": "message.delete", "message_id": created_zara["id"]})
            del_zara = ws_zara.receive_json()
            del_ali = ws_ali.receive_json()
            assert del_zara["type"] == "message.deleted"
            assert del_ali["message"]["deleted"] is True
            assert del_ali["message"]["text"] == ""


def test_typing_and_presence_events(client: TestClient) -> None:
    zara, zara_token, zara_headers = _register_user(client, name="Zara", email="zara@hearth.edu")
    ali, ali_token, _ = _register_user(client, name="Ali", email="ali@hearth.edu")

    ch_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "general", "type": "public"},
    )
    channel_id = ch_res.json()["id"]

    with client.websocket_connect(f"/ws?token={zara_token}") as ws_zara:
        snap = ws_zara.receive_json()
        assert snap["type"] == "presence.snapshot"
        assert zara["id"] in snap["online_user_ids"]

        with client.websocket_connect(f"/ws?token={ali_token}") as ws_ali:
            ali_snap = ws_ali.receive_json()
            assert set(ali_snap["online_user_ids"]) >= {zara["id"], ali["id"]}

            online_evt = ws_zara.receive_json()
            assert online_evt == {"type": "presence.update", "user_id": ali["id"], "online": True}

            ws_ali.send_json({"type": "typing.start", "channel_id": channel_id})
            typing_evt = ws_zara.receive_json()
            assert typing_evt == {
                "type": "typing.update",
                "channel_id": channel_id,
                "user_id": ali["id"],
                "is_typing": True,
            }

        offline_evt = ws_zara.receive_json()
        assert offline_evt == {"type": "presence.update", "user_id": ali["id"], "online": False}
