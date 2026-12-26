export interface Product {
  id: number;
  name: string;
  price: number | null;
  discount_price: number | null;
  rating: number | null;
  reviews_count: number | null;
}

export const demoProducts: Product[] = [
  { id: 1, name: 'iPhone 15 Pro Max 256GB', price: 120000, discount_price: 110000, rating: 4.8, reviews_count: 1250 },
  { id: 2, name: 'Samsung Galaxy S24 Ultra', price: 90000, discount_price: 85000, rating: 4.6, reviews_count: 890 },
  { id: 3, name: 'MacBook Air M2', price: 150000, discount_price: 140000, rating: 4.9, reviews_count: 567 },
  { id: 4, name: 'Sony WH-1000XM5 Наушники', price: 35000, discount_price: 32000, rating: 4.7, reviews_count: 2100 },
  { id: 5, name: 'Apple Watch Series 9', price: 45000, discount_price: 42000, rating: 4.5, reviews_count: 1800 },
  { id: 6, name: 'Dell XPS 13 Ноутбук', price: 80000, discount_price: 75000, rating: 4.4, reviews_count: 320 },
  { id: 7, name: 'iPad Pro 12.9 Планшет', price: 100000, discount_price: 95000, rating: 4.8, reviews_count: 890 },
  { id: 8, name: 'AirPods Pro 2', price: 25000, discount_price: 23000, rating: 4.6, reviews_count: 1540 },
];

// The API uses zero as a missing-value sentinel for price and rating.
export function normalize(p: Product): Product {
  const positive = (n: number | null) => n !== null && n > 0 ? n : null;
  return { ...p, price: positive(p.price), discount_price: positive(p.discount_price), rating: positive(p.rating) };
}

export const emptyFilters = { search: '', min: '', max: '', rating: '', reviews: '' };
export const columns = {
  name: 'Товар', price: 'Цена', discount_price: 'Со скидкой',
  discount: 'Скидка', rating: 'Рейтинг', reviews_count: 'Отзывы',
};
export type Column = keyof typeof columns;
export type Sort = { column: Column; descending: boolean };

const numbers = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const names = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
export const number = (n: number | null) => n === null ? '—' : numbers.format(n);
export const money = (n: number | null) => n === null ? '—' : number(n) + ' ₽';

export function discount(p: Product) {
  if (!p.price || p.discount_price === null) return null;
  return Math.round(10000 * (p.price - p.discount_price) / p.price) / 100;
}

export function filterProducts(products: Product[], filters: typeof emptyFilters) {
  const search = filters.search.trim().toLowerCase();
  const { min, max, rating, reviews } = filters;
  return products.filter(p =>
    (!search || p.name.toLowerCase().includes(search)) &&
    (!min || (p.price !== null && p.price >= +min)) &&
    (!max || (p.price !== null && p.price <= +max)) &&
    (!rating || (p.rating !== null && p.rating >= +rating)) &&
    (!reviews || (p.reviews_count !== null && p.reviews_count >= +reviews))
  );
}

// Keep only the last selection for this snapshot, never a cache of search strings.
export function createProductSelector(products: Product[]) {
  let previous = products;
  return (filters: typeof emptyFilters) => {
    const matches = filterProducts(products, filters);
    if (matches.length !== previous.length || matches.some((p, i) => p !== previous[i])) {
      previous = matches;
    }
    return previous;
  };
}

export function sortProducts(products: Product[], { column, descending }: Sort) {
  const value = (p: Product) => column === 'discount' ? discount(p) : p[column];
  return [...products].sort((a, b) => {
    const x = value(a), y = value(b);
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    const result = typeof x === 'string' ? names.compare(a.name, b.name) : x - Number(y);
    return descending ? -result : result;
  });
}

export function summarize(products: Product[]) {
  const prices: number[] = [];
  const points: { name: string; rating: number; discount: number }[] = [];
  let low = Infinity, high = 0, total = 0, stars = 0, rated = 0;
  let reviews: number | null = null;
  for (const p of products) {
    if (p.price !== null && p.price > 0) {
      prices.push(Math.round(p.price * 100));
      low = Math.min(low, p.price);
      high = Math.max(high, p.price);
      total += p.price;
    }
    if (p.reviews_count !== null) reviews = (reviews ?? 0) + p.reviews_count;
    if (p.rating !== null && p.rating > 0) {
      stars += p.rating;
      rated++;
      const percent = discount(p);
      if (percent !== null) points.push({ name: p.name, rating: p.rating, discount: percent });
    }
  }

  // Partition in kopecks so a price on a boundary cannot drift into the preceding bin.
  const first = Math.round(low * 100);
  const span = Math.round(high * 100) - first;
  const size = prices.length ? Math.min(8, span + 1) : 0;
  const boundary = (i: number) => first + Math.ceil(i * span / size);
  const bins = Array.from({ length: size }, (_, i) => {
    const start = boundary(i) / 100;
    const end = i === size - 1 ? high : (boundary(i + 1) - 1) / 100;
    return { label: start === end ? money(start) : number(start) + ' – ' + money(end), count: 0 };
  });
  for (const price of prices) {
    const index = span ? Math.min(size - 1, Math.floor((price - first) * size / span)) : 0;
    bins[index].count++;
  }
  return {
    bins, points, low, high, reviews,
    avgPrice: prices.length ? Math.round(total / prices.length) : null,
    avgRating: rated ? Math.round(stars * 10 / rated) / 10 : null,
  };
}
