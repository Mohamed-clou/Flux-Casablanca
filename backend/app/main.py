from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import stops, routes, heatmap, isochrone, stop_times, nearby, search, journey, geocode, live_nearby, vehicles, vehicle_details, gtfs_rt, dashboard, network

app = FastAPI(
    title="Transport Casablanca API",
    description="""
API intelligente de transport public pour Casablanca.

Fonctionnalités :
- GTFS statique
- GTFS-Realtime simulé
- Recherche d'arrêts
- Arrêts proches
- Géocodage
- Itinéraires
- Isochrones
- Véhicules en temps réel
- GeoJSON du réseau
- Statistiques du réseau
""",
    version="1.0.0",
    contact={
        "name": "Jihane",
        "email": "jihane@example.com"
    }
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stops.router, prefix="/api/stops", tags=["stops"])
app.include_router(routes.router, prefix="/api/routes", tags=["routes"])
app.include_router(heatmap.router, prefix="/api/heatmap", tags=["heatmap"])
app.include_router(isochrone.router, prefix="/api/isochrone", tags=["isochrone"])
app.include_router(stop_times.router, prefix="/api/stop-times", tags=["stop-times"])
app.include_router(nearby.router, prefix="/api/nearby", tags=["nearby"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(journey.router, prefix="/api/journey", tags=["journey"])
app.include_router(geocode.router, prefix="/api/geocode", tags=["geocode"])
app.include_router(live_nearby.router, prefix="/api/live-nearby", tags=["live-nearby"])
app.include_router(vehicles.router, prefix="/api/vehicles", tags=["vehicles"])
app.include_router(vehicle_details.router, prefix="/api/vehicle-details", tags=["vehicle-details"])
app.include_router(gtfs_rt.router, prefix="/api/gtfs-rt", tags=["gtfs-rt"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(network.router, prefix="/api/network", tags=["network"])

@app.get("/")
def home():
    return {"message": "Transport Casablanca API"}