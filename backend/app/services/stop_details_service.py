import pandas as pd


def get_stop_details(stop_id: str):

    stops_df = pd.read_csv("data/stops.txt")
    stop_times_df = pd.read_csv("data/stop_times.txt")

    stop = stops_df[stops_df["stop_id"] == stop_id]

    if stop.empty:
        return {"error": "Stop not found"}

    lines = set()

    filtered = stop_times_df[
        stop_times_df["stop_id"] == stop_id
    ]

    for trip in filtered["trip_id"]:

        route = trip.split("_")[0]

        lines.add(route)

    return {
        "stop_id": stop.iloc[0]["stop_id"],
        "stop_name": stop.iloc[0]["stop_name"],
        "lat": float(stop.iloc[0]["stop_lat"]),
        "lon": float(stop.iloc[0]["stop_lon"]),
        "lines": sorted(list(lines))
    }