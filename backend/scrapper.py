import asyncio
from itertools import product
import aiohttp
import json
import random
from typing import List, Dict
from urllib.parse import quote

class WildberriesScrapper:
    def __init__(self):
        self.base_url = "https://search.wb.ru/exactmatch/ru/common/v4/search"
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/json',
            'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8',
        }
    
    async def scrape_products(self, query: str, limit: int = 50) -> List[Dict]:
        """
        Scrape products from Wildberries API with improved error handling
        """
        products = []
        
        # Enhanced headers to mimic a real browser
        self.headers.update({
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9,ru;q=0.8',
            'Connection': 'keep-alive',
            'Referer': 'https://www.wildberries.ru/catalog/0/search.aspx',
            'Origin': 'https://www.wildberries.ru',
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-site',
        })

        try:
            async with aiohttp.ClientSession(headers=self.headers) as session:
                # Wildberries search API parameters
                params = {
                    'appType': '1',
                    'curr': 'rub',
                    'dest': '-1257786',
                    'query': query,
                    'resultset': 'catalog',
                    'sort': 'popular',
                    'spp': '30',  # Changed from 0 to 30 (some endpoints prefer this)
                    'suppressSpellcheck': 'false',
                }

                print(f"Making request to Wildberries API with params: {params}")
                
                try:
                    async with session.get(self.base_url, params=params, timeout=10) as response:
                        print(f"Response status: {response.status}")
                        print(f"Response headers: {dict(response.headers)}")
                        
                        if response.status != 200:
                            error_text = await response.text()
                            print(f"API Error: {error_text}")
                            raise Exception(f"API returned status {response.status}")
                        
                        # Get content type and handle response accordingly
                        content_type = response.headers.get('Content-Type', '').lower()
                        print(f"Content-Type: {content_type}")
                        
                        try:
                            if 'application/json' in content_type:
                                data = await response.json()
                            else:
                                # If not JSON, try to parse as text first
                                text_response = await response.text()
                                print(f"Raw response (first 500 chars): {text_response[:500]}")
                                data = json.loads(text_response)
                            
                            if not isinstance(data, dict) or 'data' not in data or 'products' not in data['data']:
                                print(f"Unexpected API response format: {data}")
                                raise Exception("Unexpected API response format")
                                
                            for item in data['data']['products']:
                                try:
                                    product = self._parse_product(item)
                                    if product:
                                        products.append(product)
                                        if len(products) >= limit:
                                            break
                                except Exception as e:
                                    print(f"Error parsing product: {e}")
                                    continue
                                    
                        except json.JSONDecodeError as je:
                            print(f"Failed to decode JSON response: {je}")
                            print(f"Response content: {text_response[:500]}...")
                            raise Exception("Failed to decode API response as JSON")
                                
                except asyncio.TimeoutError:
                    print("Request to Wildberries API timed out")
                    raise Exception("Request to Wildberries API timed out")
                except aiohttp.ClientError as e:
                    print(f"Network error while accessing Wildberries API: {str(e)}")
                    raise Exception(f"Network error: {str(e)}")

        except Exception as e:
            print(f"Scraping error: {str(e)}")
            print("Falling back to mock data...")
            products = self._generate_mock_data(query, limit)
        
        return products[:limit]

    def _parse_product(self, item: Dict) -> Dict:
        """
        Parse product data from Wildberries API response
        """  
        try:
            # Extract basic info
            name = item.get('name', 'Unknown Product')
            
            # Extract price information from the first available size
            price_info = None
            sizes = item.get('sizes', [])
            if sizes and isinstance(sizes, list) and len(sizes) > 0:
                price_info = sizes[0].get('price', {})
            
            # Convert prices from kopecks to rubles and round to 2 decimal places
            price = round(price_info.get('basic', 0) / 100, 2) if price_info and 'basic' in price_info else 0
            discount_price = round(price_info.get('product', 0) / 100, 2) if price_info and 'product' in price_info else None
            
            # Get rating from reviewRating or fall back to rating field
            rating = item.get('reviewRating', item.get('rating', 0))
            
            # Get reviews count from feedbacks
            reviews_count = item.get('feedbacks', 0)

            return {
                'name': name,
                'price': price,
                'discount_price': discount_price if discount_price != price else None,
                'rating': float(rating) if rating else 0.0,
                'reviews_count': int(reviews_count) if reviews_count else 0
            }
            
        except Exception as e:
            print(f"Error parsing product: {e}")
            print(f"Problematic item: {item}")
            return None

    def _generate_mock_data(self, query: str, limit: int) -> List[Dict]:
        """
        Generate mock data for testing when scrapping fails
        """
        import random

        mock_products = []
        product_names = [
            f"{query} Товар №{i}"
            for i in range(1, 6)
            for variant in ["", "Премиум ", "Бюджетный ", "Профессиональный ", "Домашний "]
        ]

        for i in range(min(limit, 20)):
            base_price = random.uniform(1000, 50000)
            discount = random.uniform(0, 30)
            discount_price = base_price * (1 - discount/100)
            mock_products.append({
                'name': random.choice(product_names).format(query=query),
                'price': round(base_price, 2),
                'discount_price': round(discount_price, 2),
                'rating': round(random.uniform(3.0, 5.0), 1),
                'reviews_count': random.randint(10, 1000)
            })
        
        return mock_products