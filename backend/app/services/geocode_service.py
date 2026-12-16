import httpx

async def geocode_place(query: str):

    url = "https://nominatim.openstreetmap.org/search"

    params = {
        "q": query,
        "format": "json",
        "limit": 1
    }

    headers = {
        "User-Agent": "Flux-Casablanca"
    }

    async with httpx.AsyncClient() as client:

        response = await client.get(
            url,
            params=params,
            headers=headers
        )

        data = response.json()

        if not data:
            return {"error": "Place not found"}

        place = data[0]

        return {
            "name": place["display_name"],
            "lat": float(place["lat"]),
            "lon": float(place["lon"])
        }