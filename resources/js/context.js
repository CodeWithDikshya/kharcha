import { createContext, useContext, useEffect, useState } from 'react';
import { get } from './api.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

/** Load an API path, again whenever it or any expense or category changes. */
export function useData(path) {
    const { version } = useApp();
    const [state, setState] = useState({ data: null, error: '', loading: true });

    useEffect(() => {
        const abort = new AbortController();
        setState((old) => ({ ...old, loading: true }));
        get(path, abort.signal).then(
            (data) => setState({ data, error: '', loading: false }),
            (error) => {
                if (error.name !== 'AbortError') setState((old) => ({ ...old, error: error.message, loading: false }));
            },
        );
        return () => abort.abort();
    }, [path, version]);

    return state;
}
