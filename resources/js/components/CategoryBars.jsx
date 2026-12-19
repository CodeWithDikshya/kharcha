import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { money } from '../format.js';

/**
 * One bar per category, all on the same scale. Aqua is within budget, red is
 * over, cream has no budget. The dim part is budget left.
 */
export default function CategoryBars({ categories, month }) {
    const rows = categories
        .filter((category) => category.total > 0 || category.budget)
        .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    const widest = Math.max(...rows.map((row) => Math.max(row.total, row.budget ?? 0)), 1);
    const still = useReducedMotion();
    const percent = (value) => `${(value / widest) * 100}%`;

    return (
        <ul className="bars">
            {rows.map((row) => {
                const over = row.budget !== null && row.total > row.budget;
                const state = row.budget === null ? 'open' : over ? 'over' : 'within';
                return (
                    <li key={row.id}>
                        <Link to={`/expenses?month=${month}&category_id=${row.id}`}>
                            <span className="bar-name">{row.name}</span>
                            <span className="bar-total">{money(row.total)}</span>
                            <span className="bar-track" aria-hidden="true">
                                {row.budget !== null && <span className="bar-budget" style={{ width: percent(row.budget) }} />}
                                {row.total > 0 && (
                                    <motion.span className={`bar-spent ${state}`} initial={still ? false : { width: 0 }}
                                        animate={{ width: percent(row.total) }} transition={still ? { duration: 0 } : { type: 'spring', visualDuration: 0.5, bounce: 0 }} />
                                )}
                            </span>
                            {row.budget !== null && (
                                <span className={over ? 'bar-note over' : 'bar-note'}>
                                    {over
                                        ? <><WarningIcon /> {money(row.total - row.budget)} over the {money(row.budget)} budget</>
                                        : row.total === row.budget
                                            ? `All of the ${money(row.budget)} budget used`
                                            : `${money(row.budget - row.total)} left of ${money(row.budget)}`}
                                </span>
                            )}
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

export function WarningIcon() {
    return (
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1.5 15.2 14H.8L8 1.5Z" fill="currentColor" />
            <path d="M8 6v4M8 11.4v1.2" stroke="var(--ground)" strokeWidth="1.6" />
        </svg>
    );
}
