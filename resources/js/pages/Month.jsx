import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { withQuery } from '../api.js';
import CategoryBars from '../components/CategoryBars.jsx';
import MonthCalendar from '../components/MonthCalendar.jsx';
import UpsAndDowns from '../components/UpsAndDowns.jsx';
import { useApp, useData } from '../context.js';
import { addMonths, dayLong, money, monthName, monthOnly, paymentMethods, today } from '../format.js';

export default function Month() {
    const { openExpense } = useApp();
    const [params, setParams] = useSearchParams();
    const now = today();
    const wanted = params.get('month') ?? '';
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(wanted) && wanted <= now.slice(0, 7) ? wanted : now.slice(0, 7);
    const { data, error, loading } = useData(`summary?month=${month}`);
    const [picked, setPicked] = useState(now);

    const goTo = (next) => setParams(next === now.slice(0, 7) ? {} : { month: next });

    // Keep the picked day if it is in this month; otherwise use the last day with spending.
    const shown = data?.month === month ? data : null;
    const selected = picked.startsWith(month) ? picked : shown?.days.at(-1)?.date ?? `${month}-01`;

    return (
        <div className={loading && data ? 'month-page loading' : 'month-page'}>
            <div className="page-head">
                <div className="stepper">
                    <button type="button" aria-label="Previous month" onClick={() => goTo(addMonths(month, -1))}><Arrow flip /></button>
                    <h1>{monthName(month)}</h1>
                    <button type="button" aria-label="Next month" disabled={month === now.slice(0, 7)} onClick={() => goTo(addMonths(month, 1))}><Arrow /></button>
                </div>
                <button type="button" className="primary" onClick={() => openExpense({ spent_on: selected })}>Add expense</button>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            {data && (
                <>
                    <Headline data={data} />
                    <UpsAndDowns data={data} today={now} onPickDay={setPicked} onPickMonth={goTo} />
                    <div className="month-grid">
                        <section aria-label="Spending by day">
                            <MonthCalendar month={data.month} days={data.days} today={now}
                                selected={selected} onSelect={setPicked} />
                        </section>
                        <DayList date={selected} />
                    </div>
                    <section className="categories">
                        <h2>Where it went</h2>
                        {data.count > 0 || data.categories.some((category) => category.budget)
                            ? <CategoryBars categories={data.categories} month={data.month} />
                            : <p className="hint">Expenses you add will be grouped by category here.</p>}
                    </section>
                </>
            )}
        </div>
    );
}

function Headline({ data }) {
    const { total, previous_total: before, is_current: current, month, categories } = data;
    const lastMonth = monthOnly(addMonths(month, -1));
    const difference = Math.abs(total - before);

    let comparison = '';
    if (before > 0) {
        const period = current ? `by this day in ${lastMonth}` : `in ${lastMonth}`;
        comparison = difference < 0.005
            ? `The same as ${period}.`
            : `That’s ${money(Math.round(difference))} ${total > before ? 'more' : 'less'} than ${period}.`;
    }

    const budgeted = categories.filter((category) => category.budget !== null);
    const budget = budgeted.reduce((sum, category) => sum + category.budget, 0);
    const used = budgeted.reduce((sum, category) => sum + category.total, 0);
    const left = Math.round(budget - used);

    return (
        <div className="headline">
            <p className="headline-main">
                {total > 0
                    ? <>You {current ? 'have spent' : 'spent'} {money(total)}{current ? ' so far' : ''}.</>
                    : 'Nothing recorded for this month yet.'}
            </p>
            <p className="headline-more">
                {comparison}{' '}
                {budget > 0
                    ? (left >= 0
                        ? `${money(left)} of your ${money(budget)} budget ${current ? 'is' : 'was'} left.`
                        : `You ${current ? 'are' : 'were'} ${money(-left)} over your ${money(budget)} budget.`)
                    : <Link to="/budgets">Set a monthly budget</Link>}
            </p>
        </div>
    );
}

function DayList({ date }) {
    const { categories, openExpense } = useApp();
    const { data, error } = useData(withQuery('expenses', { date }));
    const names = Object.fromEntries(categories.map((category) => [category.id, category.name]));
    const items = data?.data.filter((item) => item.spent_on === date) ?? [];
    const ready = data && (items.length === data.data.length);

    return (
        <section className="day-list" aria-live="polite">
            <h2>{dayLong(date)}</h2>
            {error && <p className="error">{error}</p>}
            {ready && items.length === 0 && <p className="hint">Nothing spent on this day.</p>}
            {items.length > 0 && (
                <>
                    <ul>
                        {items.map((item) => (
                            <li key={item.id}>
                                <button type="button" onClick={() => openExpense(item)} aria-label={`Edit ${item.note || names[item.category_id]}, ${money(item.amount)}`}>
                                    <span className="item-name">{item.note || names[item.category_id]}</span>
                                    <span className="item-amount">{money(item.amount)}</span>
                                    <span className="item-more">
                                        {item.note ? `${names[item.category_id] ?? ''}, ` : ''}{paymentMethods[item.payment_method]}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                    <p className="day-sum"><span>Total</span><span>{money(data.total)}</span></p>
                </>
            )}
            <button type="button" onClick={() => openExpense({ spent_on: date })}>Add to this day</button>
        </section>
    );
}

function Arrow({ flip }) {
    return (
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
            <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
