from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import stops, routes, heatmap, isochrone, stop_times

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    # On ajoute l'adresse IP spécifique que ton navigateur utilise
    allow_origins=[
        "http://localhost:8080", 
        "http://127.0.0.1:8080",
        "http://169.254.153.140:8080" 
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stops.router, prefix="/api/stops", tags=["stops"])
app.include_router(routes.router, prefix="/api/routes", tags=["routes"])
app.include_router(heatmap.router, prefix="/api/heatmap", tags=["heatmap"])
app.include_router(isochrone.router, prefix="/api/isochrone", tags=["isochrone"])
app.include_router(stop_times.router, prefix="/api/stop-times", tags=["stop-times"])

@app.get("/")
def home():
    return {"message": "Transport Casablanca API 🚇"}