import { useState } from 'react';
import { post } from '../api.js';
import Field from '../components/Field.jsx';

// A made-up graph for the picture beside the form: [x, y] from the top left, in %.
const PICTURE = [[0, 62], [14, 40], [26, 70], [40, 48], [52, 50], [66, 18], [80, 56], [100, 30]];
const DIRECTION = (from, to) => (Math.abs(from - to) < 4 ? 'same' : to < from ? 'up' : 'down');

export default function Welcome({ onEnter }) {
    const [joining, setJoining] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [problem, setProblem] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);

    const set = (name) => (event) => {
        setForm({ ...form, [name]: event.target.value });
        setErrors({ ...errors, [name]: undefined });
    };

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setProblem('');
        setNotice('');
        try {
            const { name, ...login } = form;
            if (joining) {
                await post('register', form);
                setForm({ name: '', email: form.email, password: '' });
                setErrors({});
                setJoining(false);
                setNotice('Account created. Log in to continue.');
                setBusy(false);
                return;
            }
            const data = await post('login', login);
            onEnter(data.user);
        } catch (error) {
            setErrors(error.fields ?? {});
            if (!Object.keys(error.fields ?? {}).length) setProblem(error.message);
            setBusy(false);
        }
    }

    return (
        <div className="welcome">
            <div className="welcome-form">
                <p className="wordmark"><span lang="ne">खर्च</span> Kharcha</p>
                <h1>{joining ? 'Create your account' : 'Log in to your expenses'}</h1>
                {notice && <p role="status">{notice}</p>}
                <form noValidate onSubmit={submit}>
                    {joining && (
                        <Field label="Your name" error={errors.name}>
                            {(props) => <input {...props} autoComplete="name" value={form.name} onChange={set('name')} />}
                        </Field>
                    )}
                    <Field label="Email" error={errors.email}>
                        {(props) => <input {...props} type="email" autoComplete="username" value={form.email} onChange={set('email')} />}
                    </Field>
                    <Field label="Password" error={errors.password} hint={joining ? 'At least 8 characters.' : ''}>
                        {(props) => (
                            <input {...props} type="password" autoComplete={joining ? 'new-password' : 'current-password'}
                                value={form.password} onChange={set('password')} />
                        )}
                    </Field>
                    {problem && <p className="error" role="alert">{problem}</p>}
                    <button type="submit" className="primary" disabled={busy}>{joining ? 'Create account' : 'Log in'}</button>
                </form>
                <p>
                    {joining ? 'Already have an account?' : 'First time here?'}{' '}
                    <button type="button" className="link" onClick={() => { setJoining(!joining); setErrors({}); setProblem(''); setNotice(''); }}>
                        {joining ? 'Log in' : 'Create an account'}
                    </button>
                </p>
            </div>
            <svg className="welcome-picture" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {PICTURE.slice(1).map(([x, y], i) => (
                    <line key={x} className={DIRECTION(PICTURE[i][1], y)} x1={PICTURE[i][0]} y1={PICTURE[i][1]} x2={x} y2={y} />
                ))}
            </svg>
        </div>
    );
}
