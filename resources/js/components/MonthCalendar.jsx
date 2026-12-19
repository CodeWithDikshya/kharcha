import { calendar, dayLong, money, number, short } from '../format.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Shade 1 to 5. Based on the square root of the day's share of the biggest
 * day, so one large bill (rent) doesn't wash out every ordinary day.
 */
function shade(total, biggest) {
    return total > 0 ? Math.max(1, Math.ceil(Math.sqrt(total / biggest) * 5)) : 0;
}

export default function MonthCalendar({ month, days, today, selected, onSelect }) {
    const { blanks, days: dates } = calendar(month);
    const byDate = Object.fromEntries(days.map((day) => [day.date, day]));
    const biggest = Math.max(...days.map((day) => day.total), 1);

    return (
        <div className="calendar">
            {WEEKDAYS.map((name) => (
                <div key={name} className={name === 'Sat' ? 'weekday holiday' : 'weekday'} aria-hidden="true">{name}</div>
            ))}
            {dates.map((date, index) => {
                const total = byDate[date]?.total ?? 0;
                const classes = ['day', `shade-${shade(total, biggest)}`];
                if ((blanks + index) % 7 === 6) classes.push('holiday');
                if (date === today) classes.push('today');
                return (
                    <button
                        key={date}
                        type="button"
                        className={classes.join(' ')}
                        style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                        disabled={date > today}
                        aria-pressed={date === selected}
                        aria-current={date === today ? 'date' : undefined}
                        aria-label={`${dayLong(date)}, ${total ? money(total) : 'nothing spent'}`}
                        onClick={() => onSelect(date)}
                    >
                        <span className="day-number">{index + 1}</span>
                        {total > 0 && (
                            <span className="day-total">
                                <span className="wide">{number(Math.round(total))}</span>
                                <span className="narrow">{short(total)}</span>
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
