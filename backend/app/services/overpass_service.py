import httpx


async def get_nearby_stops(lat, lon, radius=500):

    query = f"""
    [out:json][timeout:25];
    (
      node["highway"="bus_stop"](around:{radius},{lat},{lon});
      node["railway"="tram_stop"](around:{radius},{lat},{lon});
    );
    out body;
    """

    try:

        async with httpx.AsyncClient() as client:

            response = await client.post(
                "https://overpass-api.de/api/interpreter",
                content=query,
                headers={
                    "Content-Type": "text/plain",
                    "Accept": "application/json"
                },
                timeout=30
            )

        print("STATUS:", response.status_code)

        if response.status_code != 200:
            return {
                "error": f"Overpass returned {response.status_code}",
                "response": response.text
            }

        data = response.json()

        stops = []

        for element in data.get("elements", []):

            tags = element.get("tags", {})

            stops.append({
                "id": element["id"],
                "name": tags.get("name", "Unknown"),
                "lat": element["lat"],
                "lon": element["lon"],
                "type": "tram"
                if tags.get("railway") == "tram_stop"
                else "bus"
            })

        return {
            "count": len(stops),
            "stops": stops
        }

    except Exception as e:
        return {
            "error": str(e)
        }