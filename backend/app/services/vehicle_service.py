import math
import pandas as pd
import random

vehicle_positions = {}


def _route_type_from_id(route_id: str) -> str:
    return "tram" if str(route_id).upper().startswith("T") else "bus"


def _bearing_deg(lat1, lon1, lat2, lon2) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dlambda = math.radians(lon2 - lon1)
    x = math.sin(dlambda) * math.cos(phi2)
    y = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(dlambda)
    return (math.degrees(math.atan2(x, y)) + 360) % 360


def get_live_vehicles():
    shapes = pd.read_csv("data/shapes.txt")

    vehicles = []

    for shape_id in shapes["shape_id"].unique():
        route_points = (
            shapes[shapes["shape_id"] == shape_id]
            .sort_values("shape_pt_sequence")
            .reset_index(drop=True)
        )

        if shape_id not in vehicle_positions:
            vehicle_positions[shape_id] = 0

        current_index = vehicle_positions[shape_id]
        if current_index >= len(route_points):
            current_index = 0

        point = route_points.iloc[current_index]
        next_point = route_points.iloc[(current_index + 1) % len(route_points)]

        vehicle_positions[shape_id] = current_index + 1

        route_id = shape_id.split("_")[0]

        vehicles.append({
            "id": f"V_{shape_id}",
            "route_id": route_id,
            "route_short": route_id,  # TODO: remplacer par le vrai short_name une fois routes.txt branché
            "type": _route_type_from_id(route_id),
            "lat": float(point["shape_pt_lat"]),
            "lon": float(point["shape_pt_lon"]),
            "bearing": _bearing_deg(
                point["shape_pt_lat"], point["shape_pt_lon"],
                next_point["shape_pt_lat"], next_point["shape_pt_lon"],
            ),
            "speed": random.randint(20, 60),
            "status": "IN_TRANSIT",
            "sequence": int(point["shape_pt_sequence"]),
            "eta_min": random.randint(1, 15),
            "next_stop": "",  # TODO: calculer le prochain arrêt réel depuis stops.txt
        })

    return vehicles


def get_route_vehicles(route_id):
    vehicles = get_live_vehicles()
    result = []
    for vehicle in vehicles:
        if vehicle["route_id"] == route_id:  # renommé : "route" -> "route_id"
            result.append(vehicle)
    return result