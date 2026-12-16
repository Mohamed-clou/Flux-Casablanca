import pandas as pd

from app.services.live_position_service import get_moving_vehicles


def get_network_geojson():

    features = []

    # STOPS
    stops = pd.read_csv("data/stops.txt")

    for _, stop in stops.iterrows():

        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [
                    float(stop["stop_lon"]),
                    float(stop["stop_lat"])
                ]
            },
            "properties": {
                "type": "stop",
                "id": stop["stop_id"],
                "name": stop["stop_name"]
            }
        })

    
    # ROUTES
    shapes = pd.read_csv("data/shapes.txt")

    for shape_id in shapes["shape_id"].unique():

        route_shape = (
            shapes[shapes["shape_id"] == shape_id]
            .sort_values("shape_pt_sequence")
        )

        coordinates = []

        for _, point in route_shape.iterrows():

            coordinates.append([
                float(point["shape_pt_lon"]),
                float(point["shape_pt_lat"])
            ])

        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": coordinates
            },
            "properties": {
                "type": "route",
                "shape_id": shape_id,
                "route": shape_id.split("_")[0]
            }
        })



    # VEHICLES
    vehicles = get_moving_vehicles()

    for vehicle in vehicles:

        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [
                    vehicle["lon"],
                    vehicle["lat"]
                ]
            },
            "properties": {
                "type": "vehicle",
                "vehicle_id": vehicle["vehicle_id"],
                "route": vehicle["route"],
                "speed": vehicle["speed"]
            }
        })

    return {
        "type": "FeatureCollection",
        "features": features
    }