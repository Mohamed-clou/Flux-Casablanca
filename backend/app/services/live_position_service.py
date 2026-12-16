import pandas as pd
from datetime import datetime
import random


def get_moving_vehicles():

    shapes = pd.read_csv("data/shapes.txt")

    vehicles = []

    current_second = datetime.now().second

    for shape_id in shapes["shape_id"].unique():

        route_points = (
            shapes[shapes["shape_id"] == shape_id]
            .sort_values("shape_pt_sequence")
        )

        points = route_points.to_dict("records")

        if len(points) < 2:
            continue

        index = current_second % len(points)

        point = points[index]

        vehicles.append({
            "vehicle_id": f"V_{shape_id}",
            "route": shape_id.split("_")[0],
            "lat": float(point["shape_pt_lat"]),
            "lon": float(point["shape_pt_lon"]),
            "speed": random.randint(20, 60),
            "status": "IN_TRANSIT",
            "sequence": int(point["shape_pt_sequence"])
        })

    return vehicles