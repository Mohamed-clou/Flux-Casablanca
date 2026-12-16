from fastapi import APIRouter
from app.services.network_service import get_network_geojson

router = APIRouter()


@router.get("/geojson")
def network_geojson():
    return get_network_geojson()