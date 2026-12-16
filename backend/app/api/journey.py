from fastapi import APIRouter, Query
from app.services.isochrone_service import get_route_between_stops

router = APIRouter()


@router.get("/")
def route_between_stops(
    origin: str = Query(...),
    destination: str = Query(...),
):
    return get_route_between_stops(
        origin,
        destination,
    )