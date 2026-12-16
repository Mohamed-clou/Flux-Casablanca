from app.services.gtfs_service import load_routes, load_shapes


def get_routes_geojson():
    routes = load_routes()
    shapes = load_shapes()

    features = []

    for route in routes:
        route_id = route["route_id"]

        matching_shapes = {
            k: v for k, v in shapes.items() if k.startswith(route_id)
        }

        for shape_id, coords in matching_shapes.items():
            feature = {
                "type": "Feature",
                "properties": {
                    "route_id": route_id,
                    "name": route["name"],
                    "type": route["type"],
                    "color": route["color"],
                    "direction": shape_id 
                },
                "geometry": {
                    "type": "LineString",
                    "coordinates": coords
                }
            }

            features.append(feature)

    return {
        "type": "FeatureCollection",
        "features": features
    }

