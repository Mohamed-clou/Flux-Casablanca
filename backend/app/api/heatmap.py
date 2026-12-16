from fastapi import APIRouter, Query
from app.services.heatmap_service import generate_heatmap

router = APIRouter()

@router.get("/")
def heatmap(hour: int = None):
    return generate_heatmap(hour)