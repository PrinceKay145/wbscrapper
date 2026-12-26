# Wildberries product comparison

Analysts need to narrow a saved set by name, price, rating and reviews, compare offers, then check whether the distribution supports their choice. Importing a category is separate from searching saved names. Prices and filters use the original list price. All examples below are synthetic.

## Three directions

**A · Comparison sheet, selected.** Sort in place. A high-density price table and a narrow chart column share one selection. Tabular figures and teal discount percentages make price differences easy to scan. On phones, the same rows use two lines with a sort control and charts below.

    Поиск    Цена от / до    Рейтинг    Отзывы
    8 товаров   Средняя цена …          │ Распределение цен
    Товар ↑      Цена     Со скидкой    │ ▆▃▁▃▆▃▃▃
    AirPods Pro  25 000   23 000 ₽      │ Рейтинг × скидка

**B · Distribution explorer.** Start with a wide histogram, brush a range, then inspect the matching list. Large axis labels and few rows. Stack the plots above a draggable results panel on phones. Good for outliers, but adds a gesture and delays comparison.

    Цена, ₽     25 000 [▆▃▁▃▆▃▃▃] 150 000
    Выбрано     25 000 — 40 000
    AirPods Pro 2     Sony WH-1000XM5

**C · Product inspector.** Search a short list on the left, select one model for a spacious receipt-style price breakdown. On phones use a detail page with a return to results. Good for single offers, but hides adjacent prices.

    Поиск          │ AirPods Pro 2
    > AirPods      │ Цена           25 000 ₽
      Apple Watch  │ Со скидкой     23 000 ₽
      Dell XPS     │ Рейтинг         4,6

## Working rules

- Local reference notes from the design skill only. Carbon table guidance informs column sorting and the toolbar. Baymard's applied-filter pattern informs visible criteria and reset. Keep the original Russian controls and ₽ values. No external assets or research calls.
- Use dark plum ink, fine neutral rules, purple for price distribution and active controls, teal for discounts and amber for stars. Use system sans, tabular digits, compact 14px rows and 4px spacing steps. Avoid animated chart transitions during filtering.
- Name the source. Demo additions stay in memory. Show loading, retry, no records and no matches separately. Unknown values use a dash and do not enter averages. Keep full names readable, keyboard focus visible, numeric sort directions explicit and chart values available in text.
- Check the eight demo products at 1366×900 and 390×844. Compare a price sort, a 4.8 minimum rating, and an empty search followed by reset. Verify the table, totals and chart counts agree and that filtering needs no new requests.

## Review evidence

Baseline at `9ddfa89` used the built-in eight demo rows after a loopback-only API miss. The revised build uses those same rows in explicit demo mode. In offscreen WebKit, the first product moved from y=982 to 321 at 1366×900 and from y=1868 to 503 at 390×844, rounded to CSS pixels. All eight rows fit on desktop and four complete rows on mobile. Also checked 820×980 and 320×760. Separate stress fixtures included long names, seven-digit review counts and missing prices.

In production bundles running under jsdom with mocked responses, typing 120000 into the upper price field one digit at a time and selecting 4.8 triggered 14 additional fetches before and zero after. Both ended with two of eight synthetic rows. Initial fetches went from two to one. This measures request volume only. Full snapshots still use client memory and render every matching row. Larger datasets would need profiling before adding pagination.

Independent screenshot review flagged overlapping mobile metadata and ambiguous prices. Revised layouts passed that review (84/100) and an independent workflow review (86/100). Scores are internal judgments. Keyboard simulation covered sorting and returning focus after adding examples. No real device, screen reader, production latency, PostgreSQL or live marketplace verification.
