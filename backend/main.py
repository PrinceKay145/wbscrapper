from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import Optional, List
import uvicorn
from database import get_db, create_tables
from models import Product, ProductResponse
from scrapper import WildberriesScrapper

app = FastAPI(title="Product Analytics API", version='1.0.0')

#CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database table
create_tables()

@app.on_event("startup")
async def startup_event():
    print("Product Analytics API started")

@app.get("/")
async def root():
    return {"message": "Product Analytics API"}

@app.post("/api/scrape/")
async def scrape_products(category: str, db: Session = Depends(get_db)):
    """
    Scrape products from Wildberries by category/search query
    """
    if not category.strip():
        raise HTTPException(status_code=422, detail="Category must not be blank")
    try:
        scraper = WildberriesScrapper()
        products = await scraper.scrape_products(category, limit= 50)

        #Save products to database
        
        saved_count = 0
        for product_data in products:
            #Check if product already exists
            existing = db.query(Product).filter(Product.name == product_data['name']).first()
            if not existing:
                product = Product(**product_data)
                db.add(product)
                saved_count+=1
        db.commit()
        return {"message": f"Scrapped and saved {saved_count} new products", "total_scrapped": len(products)}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Category import failed") from e

@app.get("/api/products/", response_model=List[ProductResponse])
async def get_products(
    db:Session = Depends(get_db),
    min_price: Optional[float]=Query(None, description="Minimum price filter"),
    max_price: Optional[float]=Query(None, description="Maximum price filter"),
    min_rating: Optional[float] = Query(None, description="Minimum rating filter"),
    min_reviews: Optional[int] = Query(None, description="Minimum number of reviews"),
    sort_by: Optional[str] = Query("name", description="Sort by: name, price, discount_price, rating, reviews_count"),
    sort_order: Optional[str] = Query("asc", description="Sort order: asc, desc")
):
    """
    Get products from database with filtering and sorting
    """
    # The response only needs values. Avoid tracking a Product instance per row.
    query = select(
        Product.id, Product.name, Product.price, Product.discount_price,
        Product.rating, Product.reviews_count, Product.created_at,
    )

    #Apply filters
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)
    if min_rating is not None:
        query = query.filter(Product.rating >= min_rating)
    if min_reviews is not None:
        query = query.filter(Product.reviews_count >= min_reviews)

    # Applt sorting
    if hasattr(Product, sort_by):
        column = getattr(Product, sort_by)
        if sort_order == "desc":
            query = query.order_by(column.desc())
        else:
            query = query.order_by(column.asc())
    
    return db.execute(query).mappings().all()

@app.get("/api/products/stats/")
async def get_products_stats(db: Session = Depends(get_db)):
    """
    Get statistics for products (for charts)
    """
    products = db.query(Product.name, Product.price, Product.discount_price, Product.rating).all()

    if not products:
        return {"price_distribution": [], "discount_vs_rating":[]}

    prices = [p.price for p in products if p.price is not None and p.price > 0]
    price_ranges = []
    if prices:
        low, high = min(prices), max(prices)
        first = round(low * 100)
        span = round(high * 100) - first
        size = min(10, span + 1)
        counts = [0] * size
        for price in prices:
            # Include the upper endpoint in the last bin, even for a single price.
            offset = round(price * 100) - first
            index = min(offset * size // span, size - 1) if span else 0
            counts[index] += 1

        for i, count in enumerate(counts):
            start = (first + (i * span + size - 1) // size) / 100
            end = high if i == size - 1 else (first + ((i + 1) * span - 1) // size) / 100
            price_ranges.append({
                "range": f"{start:.2f}-{end:.2f}",
                "count": count,
                "range_start": start,
                "range_end": end,
            })

    #Discount vs rating data
    discount_vs_rating=[]
    for product in products:
        if product.price and product.discount_price and product.rating:
            discount_percent = ((product.price - product.discount_price)/product.price)*100
            discount_vs_rating.append({
                "discount_percent": round(discount_percent, 2),
                "rating": product.rating,
                "name":product.name
            })
    return {
        "price_distribution": price_ranges,
        "discount_vs_rating": discount_vs_rating
    }

if __name__ == "__main__":
    uvicorn.run(app, host = "0.0.0.0", port=8000)

        