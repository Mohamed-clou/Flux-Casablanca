from fastapi import APIRouter, Query
from app.services.isochrone_service import get_isochrone_polygon

router = APIRouter()

@router.get("/")
def isochrone(stop_id: str, minutes: int = Query(30)):
    return get_isochrone_polygon(stop_id, minutes)