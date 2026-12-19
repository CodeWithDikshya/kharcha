const { currency, locale, timezone, paymentMethods } = window.appConfig;

export { paymentMethods };

const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1250 => "Rs 1,250" and 99.5 => "Rs 99.50" */
export function money(value) {
    return `${currency}\u00a0${number(value)}`;
}

export function number(value) {
    const amount = Number(value);
    return Number.isInteger(amount) ? whole.format(amount) : exact.format(amount);
}

/** Rounded, for tight spaces: 18000 => "18K", 1250 => "1.3K" */
export function short(value) {
    const trim = (n) => String(Math.round(n * 10) / 10);
    if (value >= 999_950) return `${trim(value / 1_000_000)}M`;
    if (value >= 1000) return `${trim(value / 1000)}K`;
    return String(Math.round(value));
}

/** Today's date in the app's timezone, as "2026-01-31". */
export function today() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
}

// Dates travel as plain "YYYY-MM-DD" text and are read as UTC, so no
// timezone can shift them to the day before.
const asDate = (text) => new Date(`${text.length === 7 ? `${text}-01` : text}T00:00:00Z`);
const dates = (options) => {
    const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options });
    return (text) => format.format(asDate(text));
};

export const monthName = dates({ month: 'long', year: 'numeric' });
export const monthOnly = dates({ month: 'long' });
export const monthShort = dates({ month: 'short' });
export const dayLong = dates({ weekday: 'long', day: 'numeric', month: 'long' });
export const dayShort = dates({ weekday: 'short', day: 'numeric', month: 'short' });
export const dayMonth = dates({ day: 'numeric', month: 'short' });
export const dayFull = dates({ day: 'numeric', month: 'short', year: 'numeric' });

export function addMonths(month, count) {
    const date = asDate(month);
    date.setUTCMonth(date.getUTCMonth() + count);
    return date.toISOString().slice(0, 7);
}

/** Days of a month, plus how many blanks come before the 1st (weeks start on Sunday). */
export function calendar(month) {
    const first = asDate(month);
    const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return {
        blanks: first.getUTCDay(),
        days: Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
    };
}
