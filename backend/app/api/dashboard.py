from fastapi import APIRouter
from app.services.dashboard_service import get_dashboard_stats

router = APIRouter()


@router.get("/stats")
def stats():
    return get_dashboard_stats()