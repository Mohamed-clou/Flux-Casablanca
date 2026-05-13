from fastapi import APIRouter
from app.services.gtfs_service import load_routes, load_shapes

router = APIRouter()

@router.get("")
def get_routes():
    routes = load_routes()
    shapes = load_shapes()

    result = []
    for r in routes:
        coords = []
        # Cherche un shape qui commence par le route_id
        for key in shapes:
            if key.startswith(r["route_id"]):
                coords = shapes[key]
                break

        result.append({
            **r,
            "geometry": {
                "type": "LineString",
                "coordinates": coords,
            }
        })

    return result