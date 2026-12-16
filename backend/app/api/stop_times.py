from fastapi import APIRouter
from app.services.gtfs_service import load_stop_times

router = APIRouter()

@router.get("/")
def get_stop_times():
    return load_stop_times()