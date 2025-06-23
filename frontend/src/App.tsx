import React, {useState, useMemo, useEffect} from 'react';
import {BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line} from 'recharts';
import {Search, Filter, TrendingUp, Package, Star, MessageCircle} from 'lucide-react';

interface Product{
    id: number;
    name: string;
    price: number;
    discount_price: number;
    rating: number;
    reviews_count: number;
    created_at: string;
}

interface Filters{
    minPrice: string;
    maxPrice: string;
    minRating: string;
    minReviews: string;
    sortBy: string;
    sortOrder: string;
}

interface Stats{
    price_distribution:  Array<{
        range:string;
        count:number;
        range_start:number;
        range_end:number;
    }>;
    discount_vs_rating: Array<{
        discount_percent:number;
        rating:number;
        name: string;
    }>;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

const ProductAnalyticsDashboard: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [apiConnected, setApiConnected] = useState(false);
    const [filters, setFilters] = useState<Filters>({
    minPrice: '',
    maxPrice: '',
    minRating: '',
    minReviews: '',
    sortBy: 'name',
    sortOrder: 'asc'
            });
    const [searchQuery, setSearchQuery] = useState('');
    const [stats, setStats] = useState<Stats>({
    price_distribution: [],
    discount_vs_rating: []
    });
    // Mock data for demonstration
  const mockProducts: Product[] = [
    {
      id: 1,
      name: 'iPhone 15 Pro Max 256GB',
      price: 120000,
      discount_price: 110000,
      rating: 4.8,
      reviews_count: 1250,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Samsung Galaxy S24 Ultra',
      price: 90000,
      discount_price: 85000,
      rating: 4.6,
      reviews_count: 890,
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'MacBook Air M2',
      price: 150000,
      discount_price: 140000,
      rating: 4.9,
      reviews_count: 567,
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      name: 'Sony WH-1000XM5 Наушники',
      price: 35000,
      discount_price: 32000,
      rating: 4.7,
      reviews_count: 2100,
      created_at: new Date().toISOString()
    },
    {
      id: 5,
      name: 'Apple Watch Series 9',
      price: 45000,
      discount_price: 42000,
      rating: 4.5,
      reviews_count: 1800,
      created_at: new Date().toISOString()
    },
    {
      id: 6,
      name: 'Dell XPS 13 Ноутбук',
      price: 80000,
      discount_price: 75000,
      rating: 4.4,
      reviews_count: 320,
      created_at: new Date().toISOString()
    },
    {
      id: 7,
      name: 'iPad Pro 12.9 Планшет',
      price: 100000,
      discount_price: 95000,
      rating: 4.8,
      reviews_count: 890,
      created_at: new Date().toISOString()
    },
    {
      id: 8,
      name: 'AirPods Pro 2',
      price: 25000,
      discount_price: 23000,
      rating: 4.6,
      reviews_count: 1540,
      created_at: new Date().toISOString()
    }
  ];

  // Check API connection and fetch products
  const fetchProducts = async () => {
    try {
      console.log('🔄 Attempting to connect to API:', `${API_BASE_URL}/api/products/`);
      
      const queryParams = new URLSearchParams();
      if (filters.minPrice) queryParams.append('min_price', filters.minPrice);
      if (filters.maxPrice) queryParams.append('max_price', filters.maxPrice);
      if (filters.minRating) queryParams.append('min_rating', filters.minRating);
      if (filters.minReviews) queryParams.append('min_reviews', filters.minReviews);
      queryParams.append('sort_by', filters.sortBy);
      queryParams.append('sort_order', filters.sortOrder);

      const response = await fetch(`${API_BASE_URL}/api/products/?${queryParams}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ API Connected! Fetched products:', data.length);
        setProducts(data);
        setApiConnected(true);
        await fetchStats();
      } else {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.log('❌ API Connection Failed:', error);
      console.log('🔄 Using mock data for demonstration');
      setProducts(mockProducts);
      setApiConnected(false);
      generateStats(mockProducts);
    }
  };
  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/products/stats/`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
        console.log('✅ Stats fetched from API');
      }
    } catch (error) {
      console.log('❌ Stats API not available, generating from current data');
      generateStats(products);
    }
  };

  const generateStats = (productList: Product[]) => {
    if (productList.length === 0) return;

    // Price distribution
    const prices = productList.map(p => p.price).filter(p => p > 0);
    if (prices.length === 0) return;

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const step = (maxPrice - minPrice) / 8;
    
    const priceDistribution = [];
    for (let i = 0; i < 8; i++) {
      const rangeStart = minPrice + (i * step);
      const rangeEnd = minPrice + ((i + 1) * step);
      const count = prices.filter(p => p >= rangeStart && p < rangeEnd).length;
      priceDistribution.push({
        range: `${Math.round(rangeStart/1000)}k-${Math.round(rangeEnd/1000)}k`,
        count: count,
        range_start: rangeStart,
        range_end: rangeEnd
      });
    }

    // Discount vs Rating
    const discountVsRating = productList
      .filter(p => p.price > 0 && p.discount_price > 0 && p.rating > 0)
      .map(product => {
        const discountPercent = ((product.price - product.discount_price) / product.price) * 100;
        return {
          discount_percent: Math.round(discountPercent * 100) / 100,
          rating: product.rating,
          name: product.name.substring(0, 20) + (product.name.length > 20 ? '...' : '')
        };
      });

    setStats({
      price_distribution: priceDistribution,
      discount_vs_rating: discountVsRating
    });
  };

  // Initialize on component mount
  useEffect(() => {
    fetchProducts();
  }, []);

  // Update when filters change
  useEffect(() => {
    if (apiConnected) {
      fetchProducts();
    }
  }, [filters]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Apply filters
    if (filters.minPrice) {
      filtered = filtered.filter(p => p.price >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter(p => p.price <= parseFloat(filters.maxPrice));
    }
    if (filters.minRating) {
      filtered = filtered.filter(p => p.rating >= parseFloat(filters.minRating));
    }
    if (filters.minReviews) {
      filtered = filtered.filter(p => p.reviews_count >= parseInt(filters.minReviews));
    }
    if (searchQuery) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const aVal = a[filters.sortBy as keyof Product];
      const bVal = b[filters.sortBy as keyof Product];
      
      if (filters.sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return filtered;
  }, [products, filters, searchQuery]);

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const formatPrice = (price: number): string => {
    return price ? `${price.toLocaleString()} ₽` : 'N/A';
  };

  const scrapeProducts = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      console.log('🔄 Scraping products for:', searchQuery);
      
      const response = await fetch(`${API_BASE_URL}/api/scrape/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ category: searchQuery }),
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Scraping result:', result);
        await fetchProducts();
      } else {
        throw new Error(`Scraping failed: ${response.status}`);
      }
    } catch (error) {
      console.log('❌ Scraping API not available:', error);
      // Simulate scraping with additional mock data
      setTimeout(() => {
        const newMockData = mockProducts.slice(0, 4).map((product, index) => ({
          ...product,
          id: products.length + index + 1,
          name: `${searchQuery} ${product.name}`,
        }));
        
        const updatedProducts = [...products, ...newMockData];
        setProducts(updatedProducts);
        generateStats(updatedProducts);
        setLoading(false);
      }, 2000);
      return;
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Package className="text-blue-600" />
            Wildberries Product Analytics
          </h1>
          
          {/* Connection Status */}
          <div className={`mb-4 p-3 rounded-lg border ${
            apiConnected 
              ? 'bg-green-50 border-green-200' 
              : 'bg-yellow-50 border-yellow-200'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${
                apiConnected ? 'bg-green-500' : 'bg-yellow-500'
              }`}></div>
              <p className={`text-sm font-medium ${
                apiConnected ? 'text-green-800' : 'text-yellow-800'
              }`}>
                {apiConnected ? 
                  '✅ Connected to Backend API' : 
                  '⚠️ Using Demo Data (Backend Disconnected)'
                }
              </p>
            </div>
            <p className={`text-xs mt-1 ${
              apiConnected ? 'text-green-600' : 'text-yellow-600'
            }`}>
              {apiConnected ?
                `API: ${API_BASE_URL} | Database: Connected` :
                `Trying to connect to: ${API_BASE_URL}`
              }
            </p>
          </div>
          
          {/* Search and Scrape */}
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Enter product category (e.g., смартфоны, ноутбуки, наушники)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={scrapeProducts}
              disabled={loading || !searchQuery.trim()}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  Парсинг...
                </>
              ) : (
                <>
                  <Search size={16} />
                  {apiConnected ? 'Парсить товары' : 'Добавить демо товары'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Filter size={20} />
            Фильтры и сортировка
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Мин. цена (₽)</label>
              <input
                type="number"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Макс. цена (₽)</label>
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="∞"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Мин. рейтинг</label>
              <select
                value={filters.minRating}
                onChange={(e) => handleFilterChange('minRating', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Любой</option>
                <option value="4.0">4.0+</option>
                <option value="4.5">4.5+</option>
                <option value="4.8">4.8+</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Мин. отзывов</label>
              <input
                type="number"
                value={filters.minReviews}
                onChange={(e) => handleFilterChange('minReviews', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Сортировка</label>
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="name">Название</option>
                <option value="price">Цена</option>
                <option value="rating">Рейтинг</option>
                <option value="reviews_count">Отзывы</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Порядок</label>
              <select
                value={filters.sortOrder}
                onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="asc">По возрастанию</option>
                <option value="desc">По убыванию</option>
              </select>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Price Distribution */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp size={18} />
              Распределение цен
            </h3>
            {stats.price_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.price_distribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => [value, 'Количество товаров']}
                    labelFormatter={(label) => `Диапазон: ${label} руб`}
                  />
                  <Bar dataKey="count" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-300 flex items-center justify-center text-gray-500">
                Загрузка данных...
              </div>
            )}
          </div>

          {/* Discount vs Rating */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Star size={18} />
              Скидка vs Рейтинг
            </h3>
            {stats.discount_vs_rating.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats.discount_vs_rating}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="rating" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => [`${value}%`, 'Размер скидки']}
                    labelFormatter={(label) => `Рейтинг: ${label}`}
                  />
                  <Line type="monotone" dataKey="discount_percent" stroke="#10B981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-300 flex items-center justify-center text-gray-500">
                Загрузка данных...
              </div>
            )}
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Package size={18} />
            Товары ({filteredProducts.length})
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Название товара</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Цена</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Цена со скидкой</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Рейтинг</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Отзывы</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-900">Скидка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredProducts.map((product) => {
                  const discountPercent = product.price && product.discount_price ? 
                    ((product.price - product.discount_price) / product.price) * 100 : 0;
                  
                  return (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate">
                        {product.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                        {formatPrice(product.price)}
                      </td>
                      <td className="px-4 py-3 text-sm text-green-600 font-medium">
                        {formatPrice(product.discount_price)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        <div className="flex items-center gap-1">
                          <Star size={14} className="text-yellow-400 fill-current" />
                          {product.rating}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        <div className="flex items-center gap-1">
                          <MessageCircle size={14} className="text-gray-400" />
                          {product.reviews_count.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {discountPercent > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            -{Math.round(discountPercent)}%
                          </span>
                        ) : (
                          <span className="text-gray-400">Нет скидки</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {filteredProducts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Товары не найдены по заданным критериям.
              </div>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Всего товаров</p>
                <p className="text-2xl font-bold text-gray-900">{filteredProducts.length}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Средний рейтинг</p>
                <p className="text-2xl font-bold text-gray-900">
                  {filteredProducts.length > 0 ? 
                    (filteredProducts.reduce((sum, p) => sum + p.rating, 0) / filteredProducts.length).toFixed(1) : 
                    '0.0'
                  }
                </p>
              </div>
              <Star className="h-8 w-8 text-yellow-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Средняя цена</p>
                <p className="text-2xl font-bold text-gray-900">
                  {filteredProducts.length > 0 ? 
                    Math.round(filteredProducts.reduce((sum, p) => sum + p.price, 0) / filteredProducts.length).toLocaleString() + ' ₽' : 
                    '0 ₽'
                  }
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Всего отзывов</p>
                <p className="text-2xl font-bold text-gray-900">
                  {filteredProducts.reduce((sum, p) => sum + p.reviews_count, 0).toLocaleString()}
                </p>
              </div>
              <MessageCircle className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductAnalyticsDashboard;

