"""Endpoint kesehatan untuk monitoring dan health check Docker."""

from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name, "env": settings.app_env}


@router.get("/health/ready")
def readiness(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ready"}


@router.get("/system/info")
def system_info(_: User = Depends(get_current_user)) -> dict[str, Any]:
    return {
        "app_name": settings.app_name,
        "env": settings.app_env,
        "debug": settings.app_debug,
        "storage_root": settings.storage_root,
        "database_type": "sqlite" if settings.database_url.startswith("sqlite") else "postgresql",
        "allow_private_hosts": settings.allow_private_hosts_in_registry,
        "capture_worker_default": settings.capture_worker_url,
        "ai_vision": {
            "gemini_configured": bool(settings.gemini_api_key),
            "gemini_model": settings.gemini_model,
            "gemini_fallbacks": [m.strip() for m in settings.gemini_fallback_models.split(",") if m.strip()],
            "gemini_fallback_enabled": settings.gemini_allow_fallback,
        },
    }
