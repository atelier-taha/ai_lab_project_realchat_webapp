from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.channel_service import get_channel_for_user, list_accessible_channels
from app.services.message_service import (
    create_message,
    delete_message,
    edit_message,
    serialize_message,
)
from app.services.ws_manager import ws_manager
from app.utils.database import get_db
from app.utils.security import decode_access_token

router = APIRouter(tags=["websocket"])


def _authenticate_ws_user(token: str | None, db: Session) -> User | None:
    if not token:
        return None
    try:
        payload = decode_access_token(token)
    except HTTPException:
        return None

    user_id_str = payload.get("sub")
    if not user_id_str or not str(user_id_str).isdigit():
        return None
    return db.get(User, int(user_id_str))


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> None:
    user = _authenticate_ws_user(token, db)
    if user is None:
        await websocket.close(code=1008)
        return

    accessible_channels = list_accessible_channels(db, user)
    channel_ids = [ch["id"] for ch in accessible_channels]

    became_online = await ws_manager.connect(websocket, user.id, channel_ids)
    await websocket.send_json(
        {"type": "presence.snapshot", "online_user_ids": ws_manager.get_online_user_ids()}
    )
    if became_online:
        await ws_manager.broadcast_global(
            {"type": "presence.update", "user_id": user.id, "online": True},
            exclude_ws=websocket,
        )

    try:
        while True:
            data = await websocket.receive_json()
            if not isinstance(data, dict):
                continue

            event_type = data.get("type")
            client_id = data.get("client_id")

            try:
                if event_type == "message.send":
                    channel_id = int(data["channel_id"])
                    msg = create_message(db, user, channel_id, str(data.get("text", "")))
                    ws_manager.subscribe_user_to_room(user.id, channel_id)
                    await ws_manager.broadcast_to_room(
                        channel_id,
                        {
                            "type": "message.new",
                            "message": serialize_message(msg),
                            "client_id": client_id,
                        },
                    )

                elif event_type == "message.edit":
                    message_id = int(data["message_id"])
                    msg = edit_message(db, user, message_id, str(data.get("text", "")))
                    await ws_manager.broadcast_to_room(
                        msg.channel_id,
                        {"type": "message.updated", "message": serialize_message(msg)},
                    )

                elif event_type == "message.delete":
                    message_id = int(data["message_id"])
                    msg = delete_message(db, user, message_id)
                    await ws_manager.broadcast_to_room(
                        msg.channel_id,
                        {"type": "message.deleted", "message": serialize_message(msg)},
                    )

                elif event_type in {"typing.start", "typing.stop"}:
                    channel_id = int(data["channel_id"])
                    get_channel_for_user(db, channel_id, user)
                    await ws_manager.broadcast_to_room(
                        channel_id,
                        {
                            "type": "typing.update",
                            "channel_id": channel_id,
                            "user_id": user.id,
                            "is_typing": event_type == "typing.start",
                        },
                        exclude_ws=websocket,
                    )

                elif event_type == "room.subscribe":
                    channel_id = int(data["channel_id"])
                    get_channel_for_user(db, channel_id, user)
                    ws_manager.subscribe_user_to_room(user.id, channel_id)

            except HTTPException as exc:
                await websocket.send_json(
                    {"type": "error", "detail": exc.detail, "client_id": client_id}
                )
            except (KeyError, TypeError, ValueError):
                await websocket.send_json(
                    {"type": "error", "detail": "Invalid WebSocket event payload", "client_id": client_id}
                )

    except WebSocketDisconnect:
        pass
    finally:
        uid, became_offline = ws_manager.disconnect(websocket)
        if became_offline and uid is not None:
            await ws_manager.broadcast_global(
                {"type": "presence.update", "user_id": uid, "online": False}
            )
