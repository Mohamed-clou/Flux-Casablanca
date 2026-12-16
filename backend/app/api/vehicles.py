from fastapi import APIRouter
from app.services.vehicle_service import get_live_vehicles

router = APIRouter()


@router.get("/")
def vehicles():
    return get_live_vehicles()