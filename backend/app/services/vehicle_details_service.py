from app.services.vehicle_service import get_live_vehicles
import random


def get_route_vehicles(route_id):

    vehicles = get_live_vehicles()

    result = []

    for vehicle in vehicles:

        if vehicle["route"] == route_id:

            vehicle["eta_minutes"] = random.randint(1, 15)

            result.append(vehicle)

    return result