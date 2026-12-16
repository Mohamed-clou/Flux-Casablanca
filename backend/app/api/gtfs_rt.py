from fastapi import APIRouter
from app.services.live_position_service import get_moving_vehicles
router = APIRouter()


@router.get("/")
def gtfs_rt():

    vehicles = get_moving_vehicles()

    entities = []

    for v in vehicles:

        entities.append({
            "id": v["vehicle_id"],
            "vehicle": {
                "trip": {
                    "route_id": v["route"]
                },
                "position": {
                    "latitude": v["lat"],
                    "longitude": v["lon"]
                },
                "current_status": v["status"],
                "speed": v["speed"]
            }
        })

    return {
        "header": {
            "gtfs_realtime_version": "2.0"
        },
        "entity": entities
    }