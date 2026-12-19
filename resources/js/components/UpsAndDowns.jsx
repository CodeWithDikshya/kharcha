import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { calendar, dayLong, dayMonth, money, monthName, monthShort, short } from '../format.js';

const VIEWS = { days: 'Days', weeks: 'Weeks', months: 'Months' };
const REMEMBER = 'kharcha:graph';
const PAD = { top: 26, right: 14, bottom: 28, left: 44 };

/** Turn the API's numbers into points: { key, axis, title, total, open }. */
function pointsFor(view, data, today) {
    if (view === 'days') {
        const totals = Object.fromEntries(data.days.map((day) => [day.date, day.total]));
        return calendar(data.month).days.filter((date) => date <= today).map((date) => ({
            key: date, axis: String(Number(date.slice(8))), title: dayLong(date), total: totals[date] ?? 0, open: date === today,
        }));
    }
    const points = view === 'weeks'
        ? data.weeks.map((week) => ({
            key: week.start, axis: dayMonth(week.start), title: `${dayMonth(week.start)} to ${dayMonth(week.end)}`,
            total: week.total, open: week.in_progress,
        }))
        : data.months.map((item, i) => ({
            key: item.month, axis: monthShort(item.month), title: monthName(item.month),
            total: item.total, open: data.is_current && i === data.months.length - 1,
        }));

    // Skip the empty stretch before the first expense.
    const first = points.findIndex((point) => point.total > 0);
    return first === -1 ? [] : points.slice(first);
}

/** Up, down, or about the same (within 5%) as the point before. */
function direction(before, now) {
    if (Math.abs(now - before) <= Math.max(now, before) * 0.05) return 'same';
    return now > before ? 'up' : 'down';
}

/** Round grid lines: 0, 5K, 10K, 15K, 20K. */
function ticksFor(highest) {
    const rough = Math.max(highest, 1) / 4;
    const unit = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= rough);
    return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, i) => i * step);
}

export default function UpsAndDowns({ data, today, onPickDay, onPickMonth }) {
    const [view, setView] = useState(() => {
        try {
            const saved = localStorage.getItem(REMEMBER);
            return saved in VIEWS ? saved : 'weeks';
        } catch {
            return 'weeks';
        }
    });
    const points = pointsFor(view, data, today);

    function choose(next) {
        setView(next);
        try {
            localStorage.setItem(REMEMBER, next);
        } catch { /* private window: nothing to remember */ }
    }

    return (
        <section className="ups">
            <div className="ups-head">
                <h2>Ups and downs</h2>
                <div className="switch" role="group" aria-label="Show by">
                    {Object.entries(VIEWS).map(([value, label]) => (
                        <button key={value} type="button" aria-pressed={view === value} onClick={() => choose(value)}>{label}</button>
                    ))}
                </div>
            </div>
            {points.length > 1 && data.months.some((item) => item.total > 0) ? (
                <>
                    <Extremes points={points} />
                    <Graph
                        key={`${view} ${data.month}`}
                        points={points}
                        onPick={view === 'days' ? onPickDay : view === 'months' ? onPickMonth : null}
                    />
                    <ul className="key">
                        <li><Mark to="up" /> Spent more than before</li>
                        <li><Mark to="down" /> Spent less</li>
                        <li><Mark to="same" /> About the same</li>
                        {points.at(-1).open && <li><i className="dashed" /> Not finished yet</li>}
                    </ul>
                </>
            ) : <p className="hint">The graph starts once you have spending on two different {view}.</p>}
        </section>
    );
}

/** One sentence naming the biggest rise and the biggest drop. */
function Extremes({ points }) {
    const steps = points.slice(1).filter((point) => !point.open)
        .map((point, i) => ({ title: point.title, by: point.total - points[i].total }));
    const rise = steps.reduce((best, step) => (step.by > (best?.by ?? 0) ? step : best), null);
    const drop = steps.reduce((best, step) => (step.by < (best?.by ?? 0) ? step : best), null);

    return (
        <p className="extremes">
            {rise && <span><Mark to="up" /> Biggest rise: {rise.title}, up {money(Math.round(rise.by))}</span>}
            {drop && <span><Mark to="down" /> Biggest drop: {drop.title}, down {money(Math.round(-drop.by))}</span>}
        </p>
    );
}

function Mark({ to }) {
    const shape = { up: 'M6 1.5 11 10.5H1Z', down: 'M6 10.5 1 1.5H11Z', same: 'M1 4.5H11V7.5H1Z' }[to];
    return <svg className={`mark ${to}`} viewBox="0 0 12 12" aria-hidden="true"><path d={shape} /></svg>;
}

function Graph({ points, onPick }) {
    const box = useRef(null);
    const still = useReducedMotion();
    const [width, setWidth] = useState(0);
    const [active, setActive] = useState(null);

    useEffect(() => {
        // Keep the last width while the page is hidden or collapsed, so the line isn't drawn again.
        const resized = new ResizeObserver(([entry]) => setWidth((old) => entry.contentRect.width || old));
        resized.observe(box.current);
        return () => resized.disconnect();
    }, []);

    const height = width < 560 ? 230 : 290;
    const ticks = ticksFor(Math.max(...points.map((point) => point.total)));
    const gap = (width - PAD.left - PAD.right) / (points.length - 1);
    const x = (i) => PAD.left + i * gap;
    const y = (total) => height - PAD.bottom - (total / ticks.at(-1)) * (height - PAD.top - PAD.bottom);
    const radius = gap < 22 ? 3.5 : 5;
    const labelEvery = Math.ceil(46 / gap);
    const peak = points.reduce((best, point, i) => (point.total > points[best].total ? i : best), 0);

    const toward = points.map((point, i) => (i === 0 ? 'same' : direction(points[i - 1].total, point.total)));
    const nearest = (event) => {
        const left = event.clientX - box.current.getBoundingClientRect().left;
        return Math.min(points.length - 1, Math.max(0, Math.round((left - PAD.left) / gap)));
    };
    const keys = (event) => {
        const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (move) {
            event.preventDefault();
            setActive((i) => Math.min(points.length - 1, Math.max(0, (i ?? points.length - 1 - move) + move)));
        } else if (event.key === 'Enter' && active !== null) {
            onPick?.(points[active].key);
        }
    };

    const draw = (i) => (still ? { duration: 0 } : { duration: 0.6 / points.length, delay: (0.6 * i) / points.length, ease: 'linear' });
    const pop = (i) => (still ? { duration: 0 } : { type: 'spring', visualDuration: 0.25, bounce: 0.4, delay: (0.6 * i) / points.length });

    return (
        <div
            ref={box}
            className={onPick ? 'graph can-pick' : 'graph'}
            style={{ height }}
            tabIndex={0}
            role="group"
            aria-label={`Line graph from ${points[0].title} to ${points.at(-1).title}. Use the left and right arrow keys to read each point.`}
            onKeyDown={keys}
            onPointerMove={(event) => setActive(nearest(event))}
            onPointerDown={(event) => setActive(nearest(event))}
            onPointerLeave={(event) => { if (event.pointerType === 'mouse') setActive(null); }}
            onBlur={() => setActive(null)}
            onClick={(event) => onPick?.(points[nearest(event)].key)}
        >
            {width > 0 && (
                <svg width={width} height={height} aria-hidden="true">
                    {ticks.map((tick) => (
                        <g key={tick}>
                            <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
                            <text x={PAD.left - 10} y={y(tick) + 5} textAnchor="end">{short(tick)}</text>
                        </g>
                    ))}
                    {points.map((point, i) => (points.length - 1 - i) % labelEvery === 0 && (
                        <text key={point.key} x={x(i)} y={height - 6} textAnchor={i === points.length - 1 ? 'end' : 'middle'}
                            dx={i === points.length - 1 ? PAD.right - 2 : 0}>{point.axis}</text>
                    ))}
                    {active !== null && <line className="cross" x1={x(active)} x2={x(active)} y1={PAD.top} y2={height - PAD.bottom} />}

                    {points.slice(1).map((point, i) => (point.open ? (
                        <motion.line key={point.key} className="step unfinished" x1={x(i)} y1={y(points[i].total)} x2={x(i + 1)} y2={y(point.total)}
                            initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={draw(i)} />
                    ) : (
                        <motion.line key={point.key} className={`step ${toward[i + 1]}`} x1={x(i)} y1={y(points[i].total)} x2={x(i + 1)} y2={y(point.total)}
                            initial={still ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                            transition={{ ...draw(i), opacity: { duration: 0, delay: still ? 0 : (0.6 * i) / points.length } }} />
                    )))}
                    {points.map((point, i) => (
                        <motion.circle key={point.key} className={point.open ? 'dot unfinished' : `dot ${toward[i]}`} cx={x(i)} cy={y(point.total)}
                            initial={still ? false : { r: 0 }} animate={{ r: i === active ? radius + 2 : radius }}
                            transition={active === null ? pop(i) : { duration: 0.1 }} />
                    ))}
                    {active === null && (
                        <text className="peak" x={Math.min(Math.max(x(peak), PAD.left + 24), width - 34)} y={y(points[peak].total) - 12} textAnchor="middle">
                            {short(points[peak].total)}
                        </text>
                    )}
                </svg>
            )}
            <div className="tip-area" aria-live="polite">
                {active !== null && width > 0 && (
                    <Tip point={points[active]} before={points[active - 1]} to={toward[active]}
                        left={x(active)} top={y(points[active].total)} width={width} />
                )}
            </div>
        </div>
    );
}

function Tip({ point, before, to, left, top, width }) {
    const onRight = left < width / 2;
    const change = before ? Math.round(Math.abs(point.total - before.total)) : 0;
    return (
        <div className="tip" style={{ top: Math.max(0, top - 40), ...(onRight ? { left: left + 16 } : { right: width - left + 16 }) }}>
            <span>{point.title}{point.open ? ', so far' : ''}</span>
            <strong>{money(point.total)}</strong>
            {before && !point.open && (
                <span className="change"><Mark to={to} /> {to === 'same' ? 'About the same as before' : `${money(change)} ${to === 'up' ? 'more' : 'less'}`}</span>
            )}
        </div>
    );
}
