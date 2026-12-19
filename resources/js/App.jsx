import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router';
import { get, post, whenLoggedOut } from './api.js';
import { AppContext } from './context.js';
import ExpenseDialog from './components/ExpenseDialog.jsx';
import Budgets from './pages/Budgets.jsx';
import Expenses from './pages/Expenses.jsx';
import Month from './pages/Month.jsx';
import Welcome from './pages/Welcome.jsx';

export default function App() {
    const [user, setUser] = useState(undefined); // undefined = still checking
    const [problem, setProblem] = useState('');

    useEffect(() => {
        whenLoggedOut(() => setUser(null));
        get('me').then((data) => setUser(data.user), (error) => setProblem(error.message));
    }, []);

    if (problem) return <p className="page-note" role="alert">{problem}</p>;
    if (user === undefined) return null;
    if (user === null) return <Welcome onEnter={setUser} />;
    return <SignedIn key={user.id} user={user} onLeave={() => setUser(null)} />;
}

function SignedIn({ user, onLeave }) {
    const [categories, setCategories] = useState([]);
    const [version, setVersion] = useState(0); // goes up after every change, so pages reload
    const [dialog, setDialog] = useState(null); // the expense being added or edited
    const [toast, setToast] = useState(null);

    useEffect(() => {
        const abort = new AbortController();
        get('categories', abort.signal).then(setCategories, (error) => {
            if (error.name !== 'AbortError') setToast({ text: error.message, bad: true });
        });
        return () => abort.abort();
    }, [version]);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), toast.action ? 8000 : 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    const changed = useCallback(() => setVersion((n) => n + 1), []);
    const app = useMemo(
        () => ({ categories, version, changed, notify: setToast, openExpense: setDialog }),
        [categories, version, changed],
    );

    async function logOut() {
        try {
            await post('logout');
            onLeave();
        } catch (error) {
            setToast({ text: error.message, bad: true });
        }
    }

    return (
        <AppContext value={app}>
            <header className="top">
                <Link to="/" className="wordmark"><span lang="ne">खर्च</span> Kharcha</Link>
                <nav aria-label="Main">
                    <NavLink to="/" end>Month</NavLink>
                    <NavLink to="/expenses">Expenses</NavLink>
                    <NavLink to="/budgets">Budgets</NavLink>
                </nav>
                <div className="account">
                    <span className="account-name">{user.name}</span>
                    <button type="button" className="link" onClick={logOut}>Log out</button>
                </div>
            </header>

            <main>
                <Routes>
                    <Route path="/" element={<Month />} />
                    <Route path="/expenses" element={<Expenses />} />
                    <Route path="/budgets" element={<Budgets />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </main>

            {dialog && <ExpenseDialog expense={dialog} onClose={() => setDialog(null)} />}

            <div className="toast-area" role="status">
                {toast && (
                    <div className={toast.bad ? 'toast bad' : 'toast'}>
                        <span>{toast.text}</span>
                        {toast.action && (
                            <button type="button" onClick={() => { setToast(null); toast.action.run(); }}>
                                {toast.action.label}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </AppContext>
    );
}
