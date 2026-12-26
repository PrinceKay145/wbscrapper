"""Offline route tests. Never load the configured database or the marketplace."""
import json
import os
import unittest
from unittest.mock import MagicMock, patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from models import Base, Product, ProductResponse

# main creates tables on import. Keep even that operation isolated.
with patch.dict(os.environ, DATABASE_URL="sqlite://"):
    with patch("database.create_tables"):
        from main import get_products, get_products_stats, scrape_products


class ProductTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = Session(engine)
        self.addCleanup(self.db.close)

    def seed(self, *products):
        self.db.add_all(products)
        self.db.commit()

    async def test_blank_category_skips_the_import(self):
        with patch("main.WildberriesScrapper") as scraper:
            for value in ("", "   ", "\t\n"):
                with self.subTest(value=value), self.assertRaises(HTTPException) as error:
                    await scrape_products(value, self.db)
                self.assertEqual(error.exception.status_code, 422)
            scraper.assert_not_called()

    async def test_http_error_does_not_materialize_the_response_body(self):
        with patch("scrapper.aiohttp.ClientSession") as session:
            client = session.return_value.__aenter__.return_value
            client.get = MagicMock()
            response = client.get.return_value.__aenter__.return_value
            response.status = 503
            with self.assertRaises(HTTPException) as error:
                await scrape_products("fixture", self.db)
            self.assertEqual(error.exception.detail, "Category import failed")
            self.assertIn("503", str(error.exception.__cause__))
            response.text.assert_not_awaited()
            response.json.assert_not_awaited()
        self.assertEqual(self.db.query(Product).count(), 0)

    async def test_failed_import_never_saves_fake_products(self):
        with patch("scrapper.aiohttp.ClientSession", side_effect=OSError("offline")):
            with self.assertRaises(HTTPException):
                await scrape_products("demo", self.db)
        self.assertEqual(self.db.query(Product).count(), 0)

    async def test_malformed_import(self):
        with patch("scrapper.aiohttp.ClientSession") as session:
            client = session.return_value.__aenter__.return_value
            client.get = MagicMock()
            response = client.get.return_value.__aenter__.return_value
            response.status = 200
            response.headers = {"Content-Type": "application/json"}
            response.json.side_effect = json.JSONDecodeError("offline", "", 0)
            with self.assertRaises(HTTPException) as error:
                await scrape_products("demo", self.db)
        self.assertEqual(error.exception.detail, "Category import failed")
        self.assertRegex(str(error.exception.__cause__), "Failed to decode API response")
        self.assertEqual(self.db.query(Product).count(), 0)

    async def test_kopeck_boundaries(self):
        self.seed(*(Product(name=str(i), price=10 + i / 100) for i in [0, 1, 10]))
        bins = (await get_products_stats(self.db))["price_distribution"]
        self.assertEqual([b["count"] for b in bins], [1, 1] + [0] * 7 + [1])
        self.assertEqual(bins[1]["range_start"], 10.01)

    async def test_combined_filters_and_sort(self):
        self.seed(Product(name="a", price=25, rating=4, reviews_count=60),
                  Product(name="b", price=25, rating=5, reviews_count=60),
                  Product(name="c", price=50, rating=4.5, reviews_count=50),
                  Product(name="d", price=30, rating=5, reviews_count=10))
        data = await get_products(self.db, min_rating=4.5, min_reviews=50,
                                  min_price=25, max_price=50,
                                  sort_by="price", sort_order="desc")
        self.assertEqual([p.name for p in data], ["c", "b"])

    async def test_snapshot_serializes_without_tracking_product_instances(self):
        self.seed(Product(name="A", price=9.99, discount_price=8, reviews_count=0))
        self.db.expunge_all()
        rows = await get_products(self.db, None, None, None, None, "name", "asc")
        self.assertEqual(len(self.db.identity_map), 0)
        item, = rows
        data = ProductResponse.model_validate(item).model_dump(mode="json")
        self.assertEqual(data["id"], 1)
        self.assertTrue(data["created_at"])
        self.assertEqual({k: v for k, v in data.items() if k not in ("id", "created_at")},
                         {"name": "A", "price": 9.99, "discount_price": 8,
                          "rating": None, "reviews_count": 0})

    async def test_empty(self):
        self.assertEqual(await get_products_stats(self.db),
                         {"price_distribution": [], "discount_vs_rating": []})

    async def test_histogram_includes_maximum_and_ignores_missing(self):
        self.seed(Product(name="a", price=10, rating=4.5, discount_price=8),
                  Product(name="b", price=20), Product(name="c"))
        stats = await get_products_stats(self.db)
        counts = [row["count"] for row in stats["price_distribution"]]
        self.assertEqual(counts, [1] + [0] * 8 + [1])
        self.assertEqual(stats["discount_vs_rating"], [
            {"name": "a", "rating": 4.5, "discount_percent": 20}])

    async def test_equal_prices(self):
        self.seed(Product(name="a", price=10), Product(name="b", price=10))
        bins = (await get_products_stats(self.db))["price_distribution"]
        self.assertEqual([row["count"] for row in bins], [2])
