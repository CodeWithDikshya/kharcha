import { useRef, useState } from 'react';
import { post, put } from '../api.js';
import { useApp } from '../context.js';
import { money, paymentMethods, today } from '../format.js';
import useDeleteExpense from '../useDeleteExpense.js';
import Dialog from './Dialog.jsx';
import Field from './Field.jsx';

const LAST_USED = 'kharcha:last-used';

function lastUsed() {
    try {
        return JSON.parse(localStorage.getItem(LAST_USED)) ?? {};
    } catch {
        return {};
    } 

}

/** Add an expense (no id) or edit one (with id). */
export default function ExpenseDialog({ expense, onClose }) {
    const { categories, changed, notify } = useApp();
    const deleteExpense = useDeleteExpense();
    const editing = Boolean(expense.id);
    const amountRef = useRef(null);
    const [errors, setErrors] = useState({});
    const [problem, setProblem] = useState('');
    const [added, setAdded] = useState('');
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState(() => {
        const last = lastUsed();
        return {
            amount: expense.amount ? String(Number(expense.amount)) : '',
            category_id: String(expense.category_id ?? last.category_id ?? ''),
            spent_on: expense.spent_on ?? today(),
            payment_method: expense.payment_method ?? last.payment_method ?? 'cash',
            note: expense.note ?? '',
        };
    });
    const knownCategory = categories.some((category) => String(category.id) === form.category_id);

    const set = (name) => (event) => {
        setForm({ ...form, [name]: event.target.value });
        setErrors({ ...errors, [name]: undefined });
    };

    async function save(another) {
        setBusy(true);
        setProblem('');
        setAdded('');
        const values = {
            ...form,
            amount: form.amount.replace(/[,\s]/g, ''), // allow "1,25,000"
            category_id: knownCategory ? Number(form.category_id) : null,
            note: form.note.trim() || null,
        };
        try {
            const saved = editing ? await put(`expenses/${expense.id}`, values) : await post('expenses', values);
            try {
                localStorage.setItem(LAST_USED, JSON.stringify({
                    category_id: saved.category_id, payment_method: saved.payment_method,
                }));
            } catch { /* private window: nothing to remember */ }
            changed();
            const message = `${editing ? 'Saved' : 'Added'} ${money(saved.amount)}.`;
            if (another) {
                setAdded(`${message} Enter the next one.`);
                setForm({ ...form, amount: '', note: '' });
                setErrors({});
                amountRef.current?.focus();
            } else {
                notify({ text: message });
                onClose();
            }
        } catch (error) {
            setErrors(error.fields ?? {});
            if (!Object.keys(error.fields ?? {}).length) setProblem(error.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog title={editing ? 'Edit expense' : 'Add expense'} onClose={onClose}>
            <form noValidate onSubmit={(event) => { event.preventDefault(); save(false); }}>
                <Field label={`Amount (${window.appConfig.currency})`} error={errors.amount}>
                    {(props) => (
                        <input {...props} ref={amountRef} className="amount-input" inputMode="decimal" autoComplete="off"
                            autoFocus value={form.amount} onChange={set('amount')} />
                    )}
                </Field>

                <div className="field-pair">
                    <Field label="Category" error={errors.category_id}>
                        {(props) => (
                            <select {...props} value={knownCategory ? form.category_id : ''} onChange={set('category_id')}>
                                <option value="" disabled>Choose one</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>{category.name}</option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Field label="Date" error={errors.spent_on}>
                        {(props) => (
                            <input {...props} type="date" max={today()} value={form.spent_on} onChange={set('spent_on')} />
                        )}
                    </Field>
                </div>

                <fieldset className="choices">
                    <legend>Paid with</legend>
                    {Object.entries(paymentMethods).map(([value, label]) => (
                        <label key={value}>
                            <input type="radio" name="payment_method" value={value}
                                checked={form.payment_method === value} onChange={set('payment_method')} />
                            <span>{label}</span>
                        </label>
                    ))}
                </fieldset>

                <Field label="Note (optional)" error={errors.note}>
                    {(props) => <input {...props} maxLength={255} value={form.note} onChange={set('note')} />}
                </Field>

                <p className="added" role="status">{added}</p>
                {problem && <p className="error" role="alert">{problem}</p>}

                <div className="actions">
                    <button type="submit" className="primary" disabled={busy}>{editing ? 'Save changes' : 'Add expense'}</button>
                    {!editing && (
                        <button type="button" disabled={busy} onClick={() => save(true)}>Add and enter another</button>
                    )}
                    {editing && (
                        <button type="button" className="danger" disabled={busy}
                            onClick={async () => { if (await deleteExpense(expense)) onClose(); }}>
                            Delete
                        </button>
                    )}
                    <button type="button" className="link" onClick={onClose}>{added ? 'Done' : 'Cancel'}</button>
                </div>
            </form>
        </Dialog>
    );
}
