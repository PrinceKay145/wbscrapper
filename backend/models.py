from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

Base = declarative_base()

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    price = Column(Float)
    discount_price=Column(Float)
    rating=Column(Float)
    reviews_count=Column(Integer)
    created_at = Column(DateTime(timezone=True),server_default=func.now())

class ProductResponse(BaseModel):
    id: int
    name: str
    price: Optional[float]
    discount_price: Optional[float]
    rating: Optional[float]
    reviews_count: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True