from app.db.database import engine, SessionLocal
from app.db.models import Base, Stop, Route, StopTime, Shape

from app.services.gtfs_service import (
    load_stops,
    load_routes,
    load_stop_times,
    load_shapes
)

def init_db():

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    db.query(Stop).delete()
    db.query(Route).delete()
    db.query(StopTime).delete()
    db.query(Shape).delete()

    stops = load_stops()
    routes = load_routes()
    stop_times = load_stop_times()
    shapes = load_shapes()

    # STOPS
    for s in stops:
        db.add(Stop(**s))

    # ROUTES
    for r in routes:
        db.add(Route(
            route_id=r["route_id"],
            route_short_name=r["name"],
            route_long_name=r["description"],
            route_type=0,
            route_color=r["color"].replace("#", "")
        ))

    # STOP TIMES
    for st in stop_times:
        db.add(StopTime(**st))

    # SHAPES
    for shape_id, points in shapes.items():
        for seq, point in enumerate(points):
            db.add(Shape(
                shape_id=shape_id,
                lon=point[0],
                lat=point[1],
                sequence=seq
            ))

    db.commit()
    db.close()

    print("✅ DB initialized successfully")

if __name__ == "__main__":
    init_db()