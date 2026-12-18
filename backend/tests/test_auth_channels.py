from fastapi.testclient import TestClient


def _register_and_headers(
    client: TestClient,
    *,
    name: str,
    email: str,
    password: str = "secret123",
    role: str = "user",
) -> tuple[dict, dict[str, str]]:
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password, "role": role},
    )
    assert res.status_code == 201
    data = res.json()
    return data["user"], {"Authorization": f"Bearer {data['access_token']}"}


def test_register_and_login_success(client: TestClient) -> None:
    user, _ = _register_and_headers(
        client, name="Zara Malik", email="zara@hearth.edu", role="admin"
    )
    assert user["email"] == "zara@hearth.edu"
    assert user["role"] == "admin"
    assert "hashed_password" not in user

    login_res = client.post(
        "/api/auth/login",
        json={"email": "ZARA@hearth.edu", "password": "secret123"},
    )
    assert login_res.status_code == 200
    body = login_res.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["id"] == user["id"]


def test_wrong_password_rejected(client: TestClient) -> None:
    _register_and_headers(client, name="Ali Raza", email="ali@hearth.edu")
    res = client.post(
        "/api/auth/login",
        json={"email": "ali@hearth.edu", "password": "wrong-password"},
    )
    assert res.status_code == 401


def test_duplicate_email_rejected(client: TestClient) -> None:
    _register_and_headers(client, name="Sana Tariq", email="sana@hearth.edu")
    dup_res = client.post(
        "/api/auth/register",
        json={"name": "Sana Two", "email": "SANA@hearth.edu", "password": "secret123"},
    )
    assert dup_res.status_code == 409


def test_profile_update_and_roles(client: TestClient) -> None:
    _, headers = _register_and_headers(
        client, name="Bilal Ahmed", email="bilal@hearth.edu", role="user"
    )
    patch_res = client.patch(
        "/api/auth/me",
        headers=headers,
        json={"name": "Bilal A.", "title": "QA Lead"},
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["name"] == "Bilal A."
    assert updated["title"] == "QA Lead"
    assert updated["role"] == "user"


def test_public_channel_create_join_leave(client: TestClient) -> None:
    _, zara_headers = _register_and_headers(client, name="Zara", email="zara@hearth.edu")
    _, ali_headers = _register_and_headers(client, name="Ali", email="ali@hearth.edu")

    create_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "study-lounge", "description": "Chai & playlists", "type": "public"},
    )
    assert create_res.status_code == 201
    channel_id = create_res.json()["id"]

    # Ali can see public channel, join it, and leave it
    list_res = client.get("/api/channels", headers=ali_headers)
    assert any(c["id"] == channel_id for c in list_res.json())

    join_res = client.post(f"/api/channels/{channel_id}/join", headers=ali_headers)
    assert join_res.status_code == 200
    assert join_res.json()["is_member"] is True
    assert join_res.json()["member_count"] == 2

    leave_res = client.post(f"/api/channels/{channel_id}/leave", headers=ali_headers)
    assert leave_res.status_code == 200
    assert leave_res.json()["is_member"] is False


def test_private_channel_blocked_for_non_member(client: TestClient) -> None:
    _, zara_headers = _register_and_headers(client, name="Zara", email="zara@hearth.edu")
    _, bilal_headers = _register_and_headers(client, name="Bilal", email="bilal@hearth.edu")

    create_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"name": "secret-ops", "type": "private"},
    )
    assert create_res.status_code == 201
    private_id = create_res.json()["id"]

    # Bilal cannot see, fetch, join, or inspect members of private channel
    list_res = client.get("/api/channels", headers=bilal_headers)
    assert all(c["id"] != private_id for c in list_res.json())
    assert client.get(f"/api/channels/{private_id}", headers=bilal_headers).status_code == 403
    assert (
        client.post(f"/api/channels/{private_id}/join", headers=bilal_headers).status_code == 403
    )
    assert (
        client.get(f"/api/channels/{private_id}/members", headers=bilal_headers).status_code == 403
    )


def test_dm_channel_blocked_for_third_user(client: TestClient) -> None:
    _, zara_headers = _register_and_headers(client, name="Zara", email="zara@hearth.edu")
    ali, ali_headers = _register_and_headers(client, name="Ali", email="ali@hearth.edu")
    _, sana_headers = _register_and_headers(client, name="Sana", email="sana@hearth.edu")

    dm_res = client.post(
        "/api/channels",
        headers=zara_headers,
        json={"type": "dm", "member_ids": [ali["id"]]},
    )
    assert dm_res.status_code == 201
    dm_id = dm_res.json()["id"]

    assert client.get(f"/api/channels/{dm_id}", headers=ali_headers).status_code == 200
    assert client.get(f"/api/channels/{dm_id}", headers=sana_headers).status_code == 403
    assert client.get(f"/api/channels/{dm_id}/members", headers=sana_headers).status_code == 403
