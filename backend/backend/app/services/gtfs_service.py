import pandas as pd


def load_stops():
    df = pd.read_csv("data/stops.txt")
    stops = df[["stop_id", "stop_name", "stop_lat", "stop_lon"]].to_dict(orient="records")
    return stops

def load_routes():
    df = pd.read_csv("data/routes.txt")

    routes = []

    for _, row in df.iterrows():
        route_type = "tramway" if row["route_type"] == 0 else "bus"

        routes.append({
            "route_id": row["route_id"],
            "name": row["route_short_name"],
            "description": row["route_long_name"],
            "type": route_type,
            "color": f"#{row['route_color']}"
        })

    return routes

def load_shapes():
    df = pd.read_csv("data/shapes.txt")

    shapes = {}

    for _, row in df.iterrows():
        shape_id = row["shape_id"]

        if shape_id not in shapes:
            shapes[shape_id] = []

        shapes[shape_id].append([
            row["shape_pt_lon"],  # IMPORTANT GeoJSON = [lon, lat]
            row["shape_pt_lat"]
        ])

    return shapes

def load_stop_times():
    df = pd.read_csv("data/stop_times.txt")

    stop_times = df[[
        "trip_id",
        "arrival_time",
        "departure_time",
        "stop_id",
        "stop_sequence"
    ]].to_dict(orient="records")

    return stop_times

def get_lines_by_stop(stop_id):
    df = pd.read_csv("data/stop_times.txt")

    # filtrer les lignes qui passent par cet arrêt
    filtered = df[df["stop_id"] == stop_id]

    lines = set()

    for trip in filtered["trip_id"]:
        # extraire route depuis trip_id (ex: T1_D0_PEAK → T1)
        route = trip.split("_")[0]
        lines.add(route)

    return list(lines)

def get_lines_with_times(stop_id):
    df = pd.read_csv("data/stop_times.txt")

    filtered = df[df["stop_id"] == stop_id]

    result = []

    for _, row in filtered.iterrows():
        route = row["trip_id"].split("_")[0]

        result.append({
            "route": route,
            "arrival_time": row["arrival_time"]
        })

    # 🔥 TRI par heure
    result.sort(key=lambda x: x["arrival_time"])

    return result