import pandas as pd
import networkx as nx
from shapely.geometry import MultiPoint, mapping


def build_graph():
    df = pd.read_csv("data/stop_times.txt")

    G = nx.DiGraph()
    df = df.sort_values(["trip_id", "stop_sequence"])

    for trip_id in df["trip_id"].unique():
        trip_df = df[df["trip_id"] == trip_id]

        prev_stop = None

        for _, row in trip_df.iterrows():
            stop = row["stop_id"]

            G.add_node(stop)

            if prev_stop:
                G.add_edge(prev_stop, stop, weight=1)

            prev_stop = stop

    return G

def get_isochrone(stop_id, minutes):
    G = build_graph()

    lengths = nx.single_source_dijkstra_path_length(
        G,
        stop_id,
        cutoff=minutes
    )

    return {
    "reachable_stops": list(lengths.keys()),
    "count": len(lengths)
    }

def get_isochrone_polygon(stop_id, minutes=30):
    G = build_graph()

    lengths = nx.single_source_dijkstra_path_length(
        G,
        stop_id,
        cutoff=minutes
    )

    reachable_stops = list(lengths.keys())

    stops_df = pd.read_csv("data/stops.txt")

    points = []

    for stop in reachable_stops:
        row = stops_df[stops_df["stop_id"] == stop]

        if not row.empty:
            points.append((
                float(row["stop_lon"].values[0]),
                float(row["stop_lat"].values[0])
            ))

    if len(points) < 3:
        return {"error": "Not enough points for polygon"}

    polygon = MultiPoint(points).convex_hull

    return {
        "type": "Feature",
        "geometry": mapping(polygon),
        "properties": {
            "stop_id": stop_id,
            "minutes": minutes,
            "count": len(reachable_stops)
        }
    }
    