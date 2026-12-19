// Talks to the Laravel API. Login uses the normal session cookie, and the
// XSRF-TOKEN cookie Laravel sets is sent back as a header on every change.

export class ApiError extends Error {
    constructor(status, message, fields = {}) {
        super(message);
        this.status = status;
        this.fields = fields; // { amount: 'Enter the amount you spent.' }
    }
}

let onLoggedOut = () => {};
export const whenLoggedOut = (callback) => {
    onLoggedOut = callback;
};

const csrfToken = () => {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
};

async function send(method, path, body, signal) {
    try {
        return await fetch(`/api/${path}`, {
            method,
            signal,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'X-XSRF-TOKEN': csrfToken(),
                ...(body ? { 'Content-Type': 'application/json' } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        });
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new ApiError(0, 'Can’t reach the app. Check that “php artisan serve” is still running.');
    }
}

async function request(method, path, body, signal) {
    let response = await send(method, path, body, signal);

    // The security token went stale (tab left open): get a new one, try once more.
    if (response.status === 419) {
        await send('GET', 'me');
        response = await send(method, path, body, signal);
    }
    if (response.status === 204) return null;

    const data = await response.json().catch(() => ({}));
    if (response.ok) return data;

    if (response.status === 401) {
        onLoggedOut();
        throw new ApiError(401, 'You were logged out. Log in to continue.');
    }
    if (response.status === 422) {
        const fields = Object.fromEntries(Object.entries(data.errors ?? {}).map(([key, list]) => [key, list[0]]));
        throw new ApiError(422, data.message, fields);
    }
    if (response.status === 429) {
        throw new ApiError(429, 'Too many tries. Wait a minute, then try again.');
    }
    if (response.status === 404) {
        throw new ApiError(404, 'That no longer exists. Reload the page to see the latest.');
    }
    throw new ApiError(response.status, 'The server hit a problem. Details are in storage/logs/laravel.log.');
}

export const get = (path, signal) => request('GET', path, undefined, signal);
export const post = (path, body) => request('POST', path, body ?? {});
export const put = (path, body) => request('PUT', path, body);
export const del = (path, body) => request('DELETE', path, body);

/** Build "expenses?month=2026-01", leaving out empty values. */
export function withQuery(path, values) {
    const used = Object.entries(values).filter(([, value]) => value !== '' && value != null);
    return used.length ? `${path}?${new URLSearchParams(used)}` : path;
}
