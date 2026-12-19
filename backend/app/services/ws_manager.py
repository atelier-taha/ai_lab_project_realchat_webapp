import logging
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """In-memory WebSocket room and online-presence manager."""

    def __init__(self) -> None:
        self.user_sockets: dict[int, set[WebSocket]] = {}
        self.room_sockets: dict[int, set[WebSocket]] = {}
        self.socket_meta: dict[WebSocket, tuple[int, set[int]]] = {}

    async def connect(
        self, websocket: WebSocket, user_id: int, channel_ids: list[int]
    ) -> bool:
        """Accept a WebSocket, join its allowed rooms, and return True if user just came online."""
        await websocket.accept()
        was_online = bool(self.user_sockets.get(user_id))

        self.user_sockets.setdefault(user_id, set()).add(websocket)
        rooms = set(channel_ids)
        self.socket_meta[websocket] = (user_id, rooms)
        for cid in rooms:
            self.room_sockets.setdefault(cid, set()).add(websocket)

        return not was_online

    def disconnect(self, websocket: WebSocket) -> tuple[int | None, bool]:
        """Remove a WebSocket from all rooms and return (user_id, became_offline)."""
        meta = self.socket_meta.pop(websocket, None)
        if meta is None:
            return None, False

        user_id, rooms = meta
        for cid in rooms:
            sockets = self.room_sockets.get(cid)
            if sockets is not None:
                sockets.discard(websocket)
                if not sockets:
                    self.room_sockets.pop(cid, None)

        user_conns = self.user_sockets.get(user_id)
        became_offline = False
        if user_conns is not None:
            user_conns.discard(websocket)
            if not user_conns:
                self.user_sockets.pop(user_id, None)
                became_offline = True

        return user_id, became_offline

    def subscribe_user_to_room(self, user_id: int, channel_id: int) -> None:
        """Join all active sockets of a user to a newly created or joined channel room."""
        sockets = self.user_sockets.get(user_id, set())
        for ws in sockets:
            meta = self.socket_meta.get(ws)
            if meta is not None:
                meta[1].add(channel_id)
            self.room_sockets.setdefault(channel_id, set()).add(ws)

    def unsubscribe_user_from_room(self, user_id: int, channel_id: int) -> None:
        """Remove all active sockets of a user from a channel room."""
        sockets = self.user_sockets.get(user_id, set())
        room = self.room_sockets.get(channel_id)
        for ws in sockets:
            meta = self.socket_meta.get(ws)
            if meta is not None:
                meta[1].discard(channel_id)
            if room is not None:
                room.discard(ws)
        if room is not None and not room:
            self.room_sockets.pop(channel_id, None)

    def get_online_user_ids(self) -> list[int]:
        return sorted(self.user_sockets.keys())

    async def broadcast_to_room(
        self,
        channel_id: int,
        payload: dict,
        exclude_ws: WebSocket | None = None,
    ) -> None:
        """Send an event only to WebSockets subscribed to this channel room."""
        sockets = list(self.room_sockets.get(channel_id, set()))
        for ws in sockets:
            if exclude_ws is not None and ws is exclude_ws:
                continue
            try:
                await ws.send_json(payload)
            except Exception as exc:
                logger.debug("WebSocket send failed in room %s: %s", channel_id, exc)

    async def broadcast_global(
        self, payload: dict, exclude_ws: WebSocket | None = None
    ) -> None:
        """Send a presence update to every connected WebSocket."""
        sockets = list(self.socket_meta.keys())
        for ws in sockets:
            if exclude_ws is not None and ws is exclude_ws:
                continue
            try:
                await ws.send_json(payload)
            except Exception as exc:
                logger.debug("WebSocket global send failed: %s", exc)


ws_manager = ConnectionManager()
