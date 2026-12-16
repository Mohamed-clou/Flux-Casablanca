from fastapi import APIRouter
from app.services.live_nearby_service import get_nearby_stops

router = APIRouter()


@router.get("/")
def nearby(
    lat: float,
    lon: float,
    radius: int = 500
):

    return get_nearby_stops(
        lat,
        lon,
        radius
    )