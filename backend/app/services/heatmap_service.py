import pandas as pd


def generate_heatmap(hour=None):
    df = pd.read_csv("data/stop_times.txt")
    stops_df = pd.read_csv("data/stops.txt")

    if hour is not None:
        df["hour"] = df["arrival_time"].str[:2].astype(int)
        df = df[df["hour"] == hour]

    counts = df.groupby("stop_id").size().reset_index(name="count")

    max_count = counts["count"].max() if not counts.empty else 1

    heatmap = []

    for _, row in counts.iterrows():
        stop_id = row["stop_id"]
        count = row["count"]

        stop = stops_df[stops_df["stop_id"] == stop_id]

        if not stop.empty:
            heatmap.append({
                "lat": float(stop["stop_lat"].values[0]),
                "lon": float(stop["stop_lon"].values[0]),
                "weight": round(count / max_count, 3)
            })

    return heatmap