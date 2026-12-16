from fastapi import APIRouter
from app.services.search_service import search_all

router = APIRouter()


@router.get("/")
def search(q: str):
    return search_all(q)