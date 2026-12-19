from contextlib import asynccontextmanager
import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.routes.auth import router as auth_router
from app.routes.channels import router as channels_router
from app.routes.health import router as health_router
from app.routes.messages import router as messages_router
from app.routes.ws import router as ws_router
from app.utils.config import get_settings
from app.utils.database import init_db
from app.utils.logging_config import setup_logging

settings = get_settings()
setup_logging(debug=settings.debug)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database tables and upload directory on startup."""
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    try:
        init_db()
        logger.info("Database tables verified.")
    except Exception as exc:
        logger.warning("Skipping DB auto-init on startup: %s", exc)
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(OperationalError)
    async def db_operational_error_handler(_request: Request, _exc: OperationalError) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={"detail": "Database is not reachable. Check DATABASE_URL or start PostgreSQL."},
        )

    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(channels_router)
    app.include_router(messages_router)
    app.include_router(ws_router)
    return app


app = create_app()
