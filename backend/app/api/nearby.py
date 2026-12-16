from fastapi import APIRouter
from app.services.nearby_service import get_nearby_stops

router = APIRouter()

@router.get("/")
def nearby(
    lat: float,
    lon: float,
    limit: int = 5
):
    return get_nearby_stops(lat, lon, limit)