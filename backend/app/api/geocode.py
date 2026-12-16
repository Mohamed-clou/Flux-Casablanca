from fastapi import APIRouter
from app.services.geocode_service import geocode_place

router = APIRouter()

@router.get("/")
async def geocode(q: str):
    return await geocode_place(q)