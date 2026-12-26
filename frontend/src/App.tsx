import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ChartNoAxesColumn, Plus, RefreshCw, Search, X } from 'lucide-react';
import { createProductSelector, demoProducts, emptyFilters, money, normalize, number, Product, Sort, summarize } from './analytics';
import Charts from './Charts';
import Products from './Products';
import './App.css';

const api = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function App({ demo = process.env.REACT_APP_DEMO === 'true' }: { demo?: boolean }) {
  const [products, setProducts] = useState<Product[]>(demo ? demoProducts : []);
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState<Sort>({ column: 'name', descending: false });
  const opener = useRef<HTMLButtonElement>(null);
  const [category, setCategory] = useState('');
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!demo);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [importError, setImportError] = useState(false);

  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setLoadError(false);
    fetch(api + '/api/products/', { signal })
      .then(response => {
        if (!response.ok) throw Error();
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data)) throw Error();
        if (!signal.aborted) setProducts(data.map(normalize));
      })
      .catch(() => { if (!signal.aborted) setLoadError(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision, demo]);

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    const name = category.trim();
    if (!name || saving) return;
    setSaving(true);
    setImportError(false);
    try {
      if (demo) {
        setProducts(current => current.concat(demoProducts.slice(0, 4).map(p => ({
          ...p, id: current.length + p.id, name: name + ' · ' + p.name,
        }))));
      } else {
        const params = new URLSearchParams({ category: name });
        const response = await fetch(api + '/api/scrape/?' + params, { method: 'POST' });
        if (!response.ok) throw Error();
        setRevision(v => v + 1);
      }
      setCategory('');
      setAdding(false);
      requestAnimationFrame(() => opener.current?.focus());
    } catch {
      setImportError(true);
    } finally {
      setSaving(false);
    }
  }

  const select = useMemo(() => createProductSelector(products), [products]);
  const results = useMemo(() => select(filters), [select, filters]);
  const stats = useMemo(() => summarize(results), [results]);
  const active = Object.values(filters).some(Boolean);
  const invalidRange = filters.min && filters.max && +filters.min > +filters.max;
  const field = (key: keyof typeof filters) => ({
    value: filters[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setFilters({ ...filters, [key]: e.target.value }),
  });

  return <>
    <header><div className="wrap top">
      <span className="brand"><ChartNoAxesColumn aria-hidden strokeWidth={3.5} />WBScrapper</span>
      <span className="source">{demo ? 'Демоданные' : 'Данные API'}</span>
      {!demo && <button disabled={loading || saving} onClick={() => setRevision(v => v + 1)}
        aria-label="Обновить товары"><RefreshCw size={16} /></button>}
    </div></header>
    <main className="wrap">
      <div className="title">
        <h1>Товары Wildberries</h1>
        <button ref={opener} className={demo ? "examples" : "primary"} aria-expanded={adding} disabled={saving}
          onClick={() => { setImportError(false); setAdding(!adding); }}>
          {adding ? <X size={17} /> : <Plus size={17} />}
          {adding ? 'Закрыть' : demo ? 'Добавить примеры' : 'Загрузить категорию'}
        </button>
      </div>
      {adding && <form onSubmit={addCategory}>
        <label>Категория<input required placeholder="Например, наушники" value={category}
          disabled={saving} onChange={e => setCategory(e.target.value)} /></label>
        <button disabled={!category.trim() || saving || loading || loadError}>{saving ? 'Загрузка…' : demo ? 'Добавить' : 'Загрузить'}</button>
        {demo && <p>Четыре примера появятся до перезагрузки страницы.</p>}
        {importError && <p role="alert">Не удалось загрузить категорию. Повторите попытку.</p>}
      </form>}
      <div className="filters" role="search" aria-label="Фильтры товаров">
        <label className="search">Поиск по названию
          <span><Search size={17} /><input type="search" placeholder="Название товара" {...field('search')} /></span>
        </label>
        <label>Цена без скидки, от ₽<input type="number" min="0" step="any" placeholder="0" {...field('min')} /></label>
        <label>Цена без скидки, до ₽<input type="number" min="0" step="any" placeholder="Любая" {...field('max')} /></label>
        <label>Рейтинг от<select {...field('rating')}>
          <option value="">Любой</option><option value="4">4,0</option>
          <option value="4.5">4,5</option><option value="4.8">4,8</option>
        </select></label>
        <label>Отзывов от<input type="number" min="0" placeholder="0" {...field('reviews')} /></label>
        <button className="reset" disabled={!active} onClick={() => setFilters(emptyFilters)}>Сбросить</button>
      </div>
      {loading && <p role="status">Загружаем товары…</p>}
      {loadError && <div role="alert">Не удалось обновить данные. {products.length > 0 && 'Показана предыдущая выборка.'}
        <button onClick={() => setRevision(v => v + 1)}>Повторить</button></div>}
      {(!loading && !loadError) || products.length > 0 ? <>
        <div className="summary">
          <h2 aria-live="polite">Найдено <strong>{number(results.length)}</strong> из {number(products.length)}</h2>
          {results.length > 0 && <a href="#charts">К графикам ↓</a>}
          <span>Средняя до скидки <b>{money(stats.avgPrice)}</b></span>
          <span>Ср. рейтинг <b>{number(stats.avgRating)}</b></span>
          <span>Отзывов <b>{number(stats.reviews)}</b></span>
        </div>
        {results.length ? <div className="workspace">
          <div className="sheet"><Products products={results} sort={sort} setSort={setSort} /></div>
          <Charts stats={stats} />
        </div> : <p className="empty" role="status">
          {invalidRange ? 'Начальная цена выше конечной.' : products.length ?
            'Нет совпадений. Измените условия или сбросьте фильтры.' : 'В базе пока нет товаров.'}
        </p>}
      </> : null}
    </main>
  </>;
}
