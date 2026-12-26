import { memo, useMemo } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Star } from 'lucide-react';
import { Column, columns, discount, money, number, Product, Sort, sortProducts } from './analytics';

const keys = Object.keys(columns) as Column[];

type Props = { products: Product[]; sort: Sort; setSort: (value: Sort) => void };

export default memo(function Products({ products, sort, setSort }: Props) {
  const rows = useMemo(() => sortProducts(products, sort), [products, sort]);
  const Direction = sort.descending ? ArrowDown : ArrowUp;
  function changeSort(column: Column) {
    setSort({ column, descending: sort.column === column ? !sort.descending : column !== 'name' });
  }

  return <>
    <div className="mobile-sort">
      <select aria-label="Сортировка" value={sort.column} onChange={e => changeSort(e.target.value as Column)}>
        {keys.map(key => <option value={key} key={key}>{columns[key]}</option>)}
      </select>
      <button onClick={() => changeSort(sort.column)}><Direction size={16} />
        {sort.descending ? 'По убыванию' : 'По возрастанию'}
        <span className="sr-only">{sort.descending ? 'Сортировать по возрастанию' : 'Сортировать по убыванию'}</span>
      </button>
    </div>
    <table aria-label="Товары" role="table">
      <thead><tr role="row">{keys.map(key => {
        const active = sort.column === key;
        const Icon = active ? Direction : ArrowUpDown;
        return <th key={key} scope="col" role="columnheader"
          aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}>
          <button onClick={() => changeSort(key)}>{columns[key]}<Icon size={14} /></button>
        </th>;
      })}</tr></thead>
      <tbody>{rows.map(product => {
        const percent = discount(product);
        return <tr key={product.id} role="row">
          <th scope="row" role="rowheader">{product.name}</th>
          <td role="cell" className={percent && percent > 0 ? 'list-price reduced' : 'list-price'}><span className="sr-only">Цена </span>{money(product.price)}</td>
          <td role="cell" className="offer"><span className="sr-only">Со скидкой </span>{money(product.discount_price)}</td>
          <td role="cell" className="discount"><span className="sr-only">Скидка </span>
            {percent === null ? '—' : number(percent) + '%'}
          </td>
          <td role="cell" className="rating"><span className="sr-only">Рейтинг </span>
            <Star size={14} fill="currentColor" /> {number(product.rating)}
          </td>
          <td role="cell" className="reviews">{number(product.reviews_count)}<span> отзыв.</span></td>
        </tr>;
      })}</tbody>
    </table>
  </>;
});
