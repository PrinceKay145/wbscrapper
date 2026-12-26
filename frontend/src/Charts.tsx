import { memo } from 'react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { money, number, summarize } from './analytics';

type Summary = ReturnType<typeof summarize>;
const tick = { fill: '#615c70', fontSize: 12 };

export default memo(function Charts({ stats }: { stats: Summary }) {
  const { bins, points, low, high } = stats;
  return (
    <aside id="charts" tabIndex={-1} aria-label="Графики по найденным товарам">
      <section>
        <h2>Распределение цен</h2>
        <p>Количество товаров по цене до скидки</p>
        {bins.length ? <>
          <ResponsiveContainer width="100%" height={152}>
            <BarChart data={bins} margin={{ top: 23, right: 2, bottom: 2, left: 2 }}>
              <XAxis dataKey="label" hide />
              <YAxis hide allowDecimals={false} />
              <Tooltip cursor={{ fill: '#f5f1fe' }} formatter={v => [v, 'Товаров']} />
              <Bar dataKey="count" fill="#7542cc" radius={[3, 3, 0, 0]} maxBarSize={45}
                label={{ position: 'top', fill: '#4a326d', fontSize: 13 }} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          <div className="range"><span>{money(low)}</span>{high !== low && <>{bins.length > 2 && <span>{money((low + high) / 2)}</span>}<span>{money(high)}</span></>}</div>
          <details><summary>Диапазоны цен</summary><ul>{bins.map((bin, i) => <li key={i}>{bin.label} · {bin.count}</li>)}</ul></details>
        </> : <p>Нет данных о ценах</p>}
      </section>
      <section>
        <h2>Скидка и рейтинг</h2>
        <p>Рейтинг по оси X, скидка по оси Y</p>
        {points.length ? <ResponsiveContainer width="100%" height={203}>
          <ScatterChart margin={{ top: 16, right: 18, bottom: 2, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e3dfe8" strokeDasharray="3 4" />
            <XAxis type="number" dataKey="rating" name="Рейтинг" tick={tick} tickLine={false} tickCount={6}
              domain={[(min: number) => Math.max(0, Math.floor(min * 2) / 2 - 0.1), 5]} tickFormatter={number} />
            <YAxis type="number" dataKey="discount" name="Скидка" width={39} tick={tick}
              tickLine={false} axisLine={false} unit="%" domain={['auto', 'auto']} />
            <Tooltip cursor={false} content={({ payload }) => {
              const point = payload?.[0]?.payload;
              return point ? <div className="point-tip">{point.name}<br />
                Рейтинг {number(point.rating)} · скидка {number(point.discount)}%</div> : null;
            }} />
            <Scatter data={points} fill="#00776b" isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer> : <p>Нет данных о скидках и рейтингах</p>}
      </section>
    </aside>
  );
});
