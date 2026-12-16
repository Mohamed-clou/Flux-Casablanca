# Transport Flux Casablanca

A smart public transport platform for **Casablanca** (tramway and bus). It shows the network on a live map, plans journeys between two places, computes which areas you can reach in a given time (isochrones), and simulates real-time vehicle positions.

The data uses the **GTFS** standard (stops, routes, shapes, timetables) and a simulated **GTFS-Realtime** feed.

## Features

| Page | What it does |
|------|--------------|
| **Live Map** | Tram and bus lines, stops and moving vehicles on an interactive map |
| **Journey Planner** | Route from A to B (stop names, addresses or coordinates) with walking and transit legs |
| **Isochrones** | Area reachable from a stop in N minutes, computed on a graph of the network |
| **Nearby Stops** | Stops around a position, with the lines and next departure times |
| **Stops / Routes** | Search and details of every stop and line |
| **Live Vehicles** | Simulated real-time positions and speeds |
| **Admin** | Network statistics, GTFS-RT feed and network view (demo password) |

## How it works

- The backend loads the GTFS files and builds a **graph of the network with NetworkX** (stops as nodes, travel times as edges).
- **Journeys** use Dijkstra shortest paths, plus walking legs to and from the nearest stop (haversine distance).
- **Isochrones** run Dijkstra with a time limit and build a polygon around reachable stops with **Shapely**.
- **Geocoding** of addresses uses OpenStreetMap Nominatim.
- If the API is offline, the frontend switches to built-in demo data so it can still be tried.

## Tech stack

**Frontend:** React, TypeScript, Vite, TanStack Router and Start, Tailwind CSS, shadcn/ui, Leaflet / MapLibre maps
**Backend:** Python, FastAPI, pandas, NetworkX, Shapely, httpx, geopy, SQLite

## Project structure

```
backend/
  app/main.py        FastAPI app, 15 routers under /api
  app/api/           endpoints: stops, routes, journey, isochrone, nearby, vehicles, gtfs-rt, ...
  app/services/      business logic: GTFS loading, graph, routing, isochrones, geocoding
  app/db/            SQLite models
  data/              GTFS files (stops, routes, shapes, stop_times)
frontend/
  src/routes/        pages (live map, journey, isochrones, admin, ...)
  src/lib/api.ts     API client with demo-data fallback
```

## Run it locally

**Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

**Frontend**

```bash
cd frontend
cp .env.example .env            # points to http://localhost:8000
npm install
npm run dev
```

## API examples

```
GET /api/stops
GET /api/journey?origin=S01&destination=S12
GET /api/isochrone?stop_id=S01&minutes=20
GET /api/nearby?lat=33.59&lon=-7.61
GET /api/gtfs-rt
```

## Limits

- The GTFS data covers a sample of lines (T1, T2 and several bus lines), not the full official network.
- Vehicle positions are simulated, not a real operator feed.

## Authors

Mohamed Benalla and Jihane (team project).
