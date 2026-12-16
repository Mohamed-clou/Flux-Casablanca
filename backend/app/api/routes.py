from fastapi import APIRouter, Query
from app.services.gtfs_service import load_routes
from app.services.routes_service import get_routes_geojson
from app.services.live_position_service import get_moving_vehicles

router = APIRouter()

@router.get("/")
def get_routes(type: str = Query(None)):
    routes = load_routes()
    if type:
        routes = [r for r in routes if r["type"] == type]
    return routes

@router.get("/{route_id}/live")
def get_route_live(route_id: str):

    vehicles = get_moving_vehicles()

    route_vehicles = [
        v for v in vehicles
        if v["route"] == route_id
    ]

    return {
        "route": route_id,
        "vehicles": route_vehicles
    }

@router.get("/geo")
def routes_geo():
    return get_routes_geojson()