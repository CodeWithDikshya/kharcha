import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { get, withQuery } from '../api.js';
import { useApp, useData } from '../context.js';
import { addMonths, dayFull, money, monthName, number, paymentMethods, today } from '../format.js';
import useDeleteExpense from '../useDeleteExpense.js';

const FILTERS = ['month', 'category_id', 'payment_method', 'q'];

export default function Expenses() {
    const { categories, notify, openExpense, version } = useApp();
    const deleteExpense = useDeleteExpense();
    const [params, setParams] = useSearchParams();
    const filters = Object.fromEntries(FILTERS.map((name) => [name, params.get(name) ?? '']));
    const query = withQuery('expenses', filters);
    const { data, error, loading } = useData(query);
    const [more, setMore] = useState({ key: '', items: [], page: 1 });
    const [search, setSearch] = useState(filters.q);

    const names = Object.fromEntries(categories.map((category) => [category.id, category.name]));
    const thisMonth = today().slice(0, 7);
    const months = Array.from({ length: 24 }, (_, i) => addMonths(thisMonth, -i));
    if (filters.month && !months.includes(filters.month)) months.push(filters.month);

    // Extra pages belong to one exact list; a new filter or a change starts over.
    const key = `${version} ${query}`;
    const extra = more.key === key ? more : { items: [], page: 1 };
    const items = [...(data?.data ?? []), ...extra.items];
    const filtering = FILTERS.some((name) => filters[name]);

    function setFilter(name, value) {
        setParams((old) => {
            const next = new URLSearchParams(old);
            if (value) next.set(name, value);
            else next.delete(name);
            return next;
        }, { replace: true });
    }

    // Search shortly after typing stops.
    useEffect(() => {
        if (search === filters.q) return undefined;
        const timer = setTimeout(() => setFilter('q', search.trim()), 300);
        return () => clearTimeout(timer);
    }, [search]);

    async function loadMore() {
        try {
            const next = await get(withQuery('expenses', { ...filters, page: extra.page + 1 }));
            setMore({ key, items: [...extra.items, ...next.data], page: next.page });
        } catch (problem) {
            notify({ text: problem.message, bad: true });
        }
    }

    return (
        <>
            <div className="page-head">
                <h1>Expenses</h1>
                <button type="button" className="primary" onClick={() => openExpense({})}>Add expense</button>
            </div>

            <div className="filters">
                <select aria-label="Month" value={filters.month} onChange={(event) => setFilter('month', event.target.value)}>
                    <option value="">All months</option>
                    {months.map((month) => <option key={month} value={month}>{monthName(month)}</option>)}
                </select>
                <select aria-label="Category" value={filters.category_id} onChange={(event) => setFilter('category_id', event.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <select aria-label="Paid with" value={filters.payment_method} onChange={(event) => setFilter('payment_method', event.target.value)}>
                    <option value="">Paid any way</option>
                    {Object.entries(paymentMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <input type="search" aria-label="Search notes" placeholder="Search notes" value={search}
                    onChange={(event) => setSearch(event.target.value)} />
                {filtering && (
                    <button type="button" className="link" onClick={() => { setSearch(''); setParams({}, { replace: true }); }}>Clear filters</button>
                )}
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            {data && (
                <div className={loading ? 'loading' : undefined}>
                    <div className="list-head">
                        <p><strong>{money(data.total)}</strong> across {number(data.count)} {data.count === 1 ? 'expense' : 'expenses'}</p>
                        {data.count > 0 && <a href={`/api/${withQuery('expenses/export', filters)}`}>Download CSV</a>}
                    </div>

                    {data.count === 0 ? (
                        <p className="page-note">
                            {filtering ? 'No expenses match these filters.' : 'No expenses yet. Add the first one to get started.'}
                        </p>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th scope="col">Date</th>
                                    <th scope="col">Category</th>
                                    <th scope="col">Note</th>
                                    <th scope="col">Paid with</th>
                                    <th scope="col" className="right">Amount</th>
                                    <th scope="col"><span className="hidden">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="cell-date">{dayFull(item.spent_on)}</td>
                                        <td className="cell-category">{names[item.category_id]}</td>
                                        <td className="cell-note">{item.note}</td>
                                        <td className="cell-method">{paymentMethods[item.payment_method]}</td>
                                        <td className="cell-amount right">{money(item.amount)}</td>
                                        <td className="cell-actions right">
                                            <button type="button" className="link" onClick={() => openExpense(item)}>Edit</button>
                                            <button type="button" className="link danger" onClick={() => deleteExpense(item)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {extra.page < data.last_page && (
                        <button type="button" className="load-more" onClick={loadMore}>Show more</button>
                    )}
                </div>
            )}
        </>
    );
}
