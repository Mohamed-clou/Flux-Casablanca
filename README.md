# Flux Casablanca (UrbanFlow)

A web dashboard to explore and analyze the **public transport network of Casablanca** (tramway and bus lines): see the network on a map, find congested areas by hour, and compute which areas you can reach from a stop in a given time.

The data follows the **GTFS** format (the standard used by transit agencies for stops, routes and timetables).

## Features

| Page | What it does |
|------|--------------|
| **Dashboard** | Overview of the network on an interactive map, filter by tram / bus |
| **Network** | All tramway and bus lines with their stops and colors |
| **Heatmap** | Traffic density by hour of the day (hour slider) |
| **Isochrones** | Areas reachable from a stop in 10, 20, 30 or 45 minutes, and comparison between two stops |
| **Analysis** | Top 10 busiest stops, congestion and ridership per hour, congested and badly served zones |
| **Admin** | Management of the GTFS data |

## Tech stack

**Frontend**
- React + TypeScript, Vite
- TanStack Router and TanStack Query
- MapLibre GL and deck.gl for the maps and heatmap layers
- Recharts for the charts
- Tailwind CSS and shadcn/ui (Radix) components

**Backend**
- Python, FastAPI
- GTFS files (`stops.txt`, `routes.txt`, `shapes.txt`, `stop_times.txt`) for Casablanca lines T1, T2 and several bus lines

## Architecture

```
frontend/  React app (maps, charts, pages)
backend/   FastAPI REST API that reads the GTFS data
  backend/app/main.py   API entry point
  backend/data/         GTFS files
```

API endpoints:

| Endpoint | Description |
|----------|-------------|
| `GET /api/stops` | List of stops with coordinates |
| `GET /api/routes` | Tram and bus lines with their geometry |
| `GET /api/heatmap?hour=8` | Congestion points for a given hour |
| `GET /api/isochrone?stop_id=S01&minutes=20` | Reachable area from a stop |
| `GET /api/stop-times` | Timetables |

If the API is not reachable, the frontend falls back to built-in sample data, so the interface can be tried on its own.

## Run it locally

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

To connect it to the API, create `frontend/.env` with:

```
VITE_API_URL=http://localhost:8000/api
```

**Backend**

```bash
cd backend/backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install fastapi uvicorn
uvicorn app.main:app --reload --port 8000
```

Then open the API docs at http://localhost:8000/docs.

## Status

Work in progress. Next steps:
- Push the API route modules (`app/api/`) and fill `requirements.txt`
- Use real GTFS data from the Casablanca transport operator
- Deploy a live demo

## Author

Mohamed Benalla, cybersecurity and IT student, Morocco.
