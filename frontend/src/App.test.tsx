import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { createProductSelector, demoProducts, emptyFilters, filterProducts, normalize, sortProducts, summarize } from './analytics';

const request = jest.fn();
const response = (products = demoProducts) => ({ ok: true, json: async () => products });
const change = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const button = (name: string) => screen.getByRole('button', { name });
const rows = () => screen.getAllByRole('rowheader').map(row => row.textContent);

beforeEach(() => {
  global.fetch = request.mockReset();
  // JSDOM has no layout. Exercise real chart inputs and the accessible range list.
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

test('demo additions stay local, preserve filters and return keyboard focus', async () => {
  render(<App demo />);
  change(/Поиск/, 'тест');
  const opener = button('Добавить примеры');
  userEvent.click(opener);
  change(/Категория/, 'Тест');
  userEvent.click(button('Добавить'));
  expect(rows()).toHaveLength(4);
  expect(screen.getByText(/Найдено/)).toHaveTextContent('Найдено 4 из 12');
  await waitFor(() => expect(opener).toHaveFocus());
  expect(request).not.toHaveBeenCalled();
});

test('one snapshot serves typed filters, ratings, sorting, zero results and reset', async () => {
  request.mockResolvedValueOnce(response());
  render(<App demo={false} />);
  expect(screen.getByRole('status')).toHaveTextContent('Загружаем');
  await screen.findByText('AirPods Pro 2');
  userEvent.type(screen.getByLabelText(/Цена без скидки, до/), '120000');
  change(/Рейтинг от/, '4.8');
  change(/Отзывов от/, '800');
  expect(rows()).toEqual(['iPad Pro 12.9 Планшет', 'iPhone 15 Pro Max 256GB']);
  expect(screen.getByText('110 000 ₽', { selector: 'b' })).toBeInTheDocument();
  expect(screen.getByText(/Найдено/)).toHaveTextContent('Найдено 2 из 8');
  userEvent.click(button('Цена'));
  expect(rows()[0]).toMatch(/iPhone/);
  change(/Поиск/, 'zzz');
  expect(screen.getByText(/Нет совпадений/)).toBeInTheDocument();
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByText('Распределение цен')).toBeNull();
  userEvent.click(button('Сбросить'));
  expect(rows()[0]).toBe('MacBook Air M2');
  expect(rows()).toHaveLength(8);
  expect(request).toHaveBeenCalledTimes(1);
});

test('invalid range is recoverable and mobile sort matches header sorting', () => {
  render(<App demo />);
  change(/Цена без скидки, от/, '120000');
  change(/Цена без скидки, до/, '5000');
  expect(screen.getByRole('status')).toHaveTextContent('Начальная цена выше конечной');
  userEvent.click(button('Сбросить'));
  change(/Сортировка/, 'reviews_count');
  expect(rows()[0]).toMatch(/Sony/);
  userEvent.click(button('По убыванию Сортировать по возрастанию'));
  expect(rows()[0]).toMatch(/Dell/);
});

test('failed load shows retry and an empty database never falls back to demo', async () => {
  request.mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce(response([]));
  render(<App demo={false} />);
  await screen.findByRole('alert');
  userEvent.click(button('Повторить'));
  expect(await screen.findByText(/В базе пока нет/)).toBeInTheDocument();
  expect(screen.queryByText('AirPods Pro 2')).toBeNull();
});

test('API import uses the category query, reports failure, then refreshes on success', async () => {
  request.mockResolvedValueOnce(response([])).mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce(response());
  render(<App demo={false} />);
  await screen.findByText(/В базе пока нет/);
  userEvent.click(button('Загрузить категорию'));
  change(/Категория/, 'часы & спорт');
  userEvent.click(button('Загрузить'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить');
  expect(screen.queryByRole('table')).toBeNull();
  expect(request.mock.calls[1][0]).toMatch('/api/scrape/?' + new URLSearchParams({ category: 'часы & спорт' }));
  expect(request.mock.calls[1][1].method).toBe('POST');
  userEvent.click(button('Загрузить'));
  await screen.findByText('AirPods Pro 2');
  expect(request).toHaveBeenCalledTimes(4);
});

test('histogram and scatter follow the same selection including singleton and maximum', () => {
  expect(summarize(demoProducts).bins.map(b => b.count)).toEqual([2, 1, 0, 1, 2, 0, 1, 1]);
  const selected = filterProducts(demoProducts, { ...emptyFilters, search: '  macBOOK ' });
  const stats = summarize(selected);
  expect(stats.bins).toEqual([{ label: '150 000 ₽', count: 1 }]);
  expect(stats.points).toEqual([{ name: 'MacBook Air M2', rating: 4.9, discount: 6.67 }]);
  expect(summarize([]).bins).toEqual([]);
});

test('kopeck boundaries are exact and close prices do not produce empty duplicate bins', () => {
  const products = [10, 10.01, 10.08].map(price => ({ ...demoProducts[0], price }));
  expect(summarize(products).bins.map(b => b.count)).toEqual([1, 1, 0, 0, 0, 0, 0, 1]);
  expect(summarize(products.slice(0, 2)).bins.map(b => b.count)).toEqual([1, 1]);
});

test('missing values stay unknown, sort last and never appear as free offers', () => {
  const missing = normalize({ id: 9, name: 'Нет цены', price: 0, discount_price: 0, rating: 0, reviews_count: 0 });
  expect(missing).toMatchObject({ price: null, discount_price: null, rating: null, reviews_count: 0 });
  const products = [missing, demoProducts[0]];
  expect(sortProducts(products, { column: 'price', descending: false })[1]).toEqual(missing);
  expect(filterProducts(products, { ...emptyFilters, max: '100' })).toEqual([]);
  expect(summarize(products)).toMatchObject({ avgPrice: 120000, avgRating: 4.8, reviews: 1250 });
  expect(summarize([missing])).toMatchObject({ avgPrice: null, avgRating: null, reviews: 0 });
});

test('only unchanged selections reuse the table and chart inputs', () => {
  const products = demoProducts.slice(0, 2);
  const select = createProductSelector(products);
  expect(select({ ...emptyFilters, min: '90000' })).toBe(products);
  const first = select({ ...emptyFilters, search: 'iph' });
  expect(first).toEqual([products[0]]);
  expect(select({ ...emptyFilters, search: 'iPhone' })).toBe(first);
  expect(select({ ...emptyFilters, search: 'Samsung' })).toEqual([products[1]]);
  expect(select(emptyFilters)).toEqual(products);
});

test('refresh replaces the previous selection even when IDs are unchanged', async () => {
  const original = demoProducts[0];
  request.mockResolvedValueOnce(response([original]))
    .mockResolvedValueOnce(response([{ ...original, price: 123456 }]));
  render(<App demo={false} />);
  await screen.findByText(original.name);
  change(/Поиск/, 'iphone');
  userEvent.click(button('Обновить товары'));
  expect(await screen.findByText('123 456 ₽', { selector: 'b' })).toBeInTheDocument();
  expect(screen.getByRole('table')).toHaveTextContent('123 456 ₽');
  expect(request).toHaveBeenCalledTimes(2);
});
