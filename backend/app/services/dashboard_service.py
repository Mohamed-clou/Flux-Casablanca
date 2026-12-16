import pandas as pd
from app.services.live_position_service import get_moving_vehicles


def get_dashboard_stats():
    stops = pd.read_csv("data/stops.txt")
    routes = pd.read_csv("data/routes.txt")
    vehicles = get_moving_vehicles()

    tram_lines = int((routes["route_type"] == 0).sum())
    bus_lines = int((routes["route_type"] == 3).sum())

    lon_min = float(stops["stop_lon"].min())
    lon_max = float(stops["stop_lon"].max())
    lat_min = float(stops["stop_lat"].min())
    lat_max = float(stops["stop_lat"].max())

    coverage_km2 = round(((lon_max - lon_min) * 111) * ((lat_max - lat_min) * 111), 1)

    return {
        "total_stops": int(len(stops)),
        "total_routes": int(len(routes)),
        "live_vehicles": int(len(vehicles)),
        "feed_status": "Live" if vehicles else "Idle",
        "network_coverage_km2": coverage_km2,
        "tram_lines": tram_lines,
        "bus_lines": bus_lines,
        "daily_riders": int(len(vehicles) * 120),
    }