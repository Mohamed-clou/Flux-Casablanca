import pandas as pd
from math import radians, sin, cos, sqrt, atan2


def haversine(lat1, lon1, lat2, lon2):

    R = 6371000

    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = (
        sin(dlat / 2) ** 2
        + cos(radians(lat1))
        * cos(radians(lat2))
        * sin(dlon / 2) ** 2
    )

    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return R * c


def get_nearby_stops(lat, lon, radius=500):

    df = pd.read_csv("data/stops.txt")

    results = []

    for _, row in df.iterrows():

        distance = haversine(
            lat,
            lon,
            row["stop_lat"],
            row["stop_lon"]
        )

        if distance <= radius:

            results.append({
                "stop_id": row["stop_id"],
                "stop_name": row["stop_name"],
                "lat": row["stop_lat"],
                "lon": row["stop_lon"],
                "distance": round(distance)
            })

    results.sort(key=lambda x: x["distance"])

    return results