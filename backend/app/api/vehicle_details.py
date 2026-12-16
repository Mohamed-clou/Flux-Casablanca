from fastapi import APIRouter
from app.services.vehicle_details_service import get_route_vehicles

router = APIRouter()


@router.get("/{route_id}")
def route_vehicles(route_id: str):

    return get_route_vehicles(route_id)