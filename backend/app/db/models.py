from sqlalchemy import Column, String, Float, Integer
from app.db.database import Base

class Stop(Base):
    __tablename__ = "stops"

    stop_id = Column(String, primary_key=True)
    stop_name = Column(String)
    stop_lat = Column(Float)
    stop_lon = Column(Float)


class Route(Base):
    __tablename__ = "routes"

    route_id = Column(String, primary_key=True)
    route_short_name = Column(String)
    route_long_name = Column(String)
    route_type = Column(Integer)
    route_color = Column(String)


class StopTime(Base):
    __tablename__ = "stop_times"

    id = Column(Integer, primary_key=True, autoincrement=True)
    trip_id = Column(String)
    stop_id = Column(String)
    arrival_time = Column(String)
    departure_time = Column(String)
    stop_sequence = Column(Integer)


class Shape(Base):
    __tablename__ = "shapes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    shape_id = Column(String)
    lat = Column(Float)
    lon = Column(Float)
    sequence = Column(Integer)