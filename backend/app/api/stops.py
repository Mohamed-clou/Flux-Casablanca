from fastapi import APIRouter
from app.services.gtfs_service import load_stops, get_lines_by_stop, get_lines_with_times, search_stops
from app.services.stop_details_service import get_stop_details

router = APIRouter()

@router.get("/")
def get_stops():
    return load_stops()

@router.get("/search")
def search(query: str):
    return search_stops(query)

@router.get("/{stop_id}")
def stop_details(stop_id: str):
    return get_stop_details(stop_id)

@router.get("/{stop_id}/lines")
def lines(stop_id: str):
    return get_lines_by_stop(stop_id)

@router.get("/{stop_id}/schedule")
def schedule(stop_id: str):
    return get_lines_with_times(stop_id)
