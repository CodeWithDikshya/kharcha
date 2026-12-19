import { useState } from 'react';
import { del, post, put } from '../api.js';
import Dialog from '../components/Dialog.jsx';
import Field from '../components/Field.jsx';
import { useApp } from '../context.js';
import { money, number } from '../format.js';

const { currency } = window.appConfig;
const clean = (text) => text.replace(/[,\s]/g, '') || null;

export default function Budgets() {
    const { categories } = useApp();
    const [removing, setRemoving] = useState(null);
    const total = categories.reduce((sum, category) => sum + Number(category.monthly_budget ?? 0), 0);

    return (
        <div className="budgets-page">
            <div className="page-head">
                <h1>Budgets and categories</h1>
            </div>
            <p className="intro">
                {total > 0
                    ? <>Your budgets add up to <strong>{money(total)}</strong> a month. Leave a budget empty for no limit.</>
                    : 'Set how much you want to spend on each category in a month. Leave it empty for no limit.'}
            </p>

            <ul className="budget-list">
                {categories.map((category) => (
                    <CategoryRow key={`${category.id} ${category.name} ${category.monthly_budget}`}
                        category={category} onRemove={() => setRemoving(category)} />
                ))}
            </ul>

            <NewCategory />
            {removing && <RemoveCategory category={removing} onClose={() => setRemoving(null)} />}
        </div>
    );
}

function CategoryRow({ category, onRemove }) {
    const { changed, notify } = useApp();
    const savedBudget = category.monthly_budget === null ? '' : String(Number(category.monthly_budget));
    const [name, setName] = useState(category.name);
    const [budget, setBudget] = useState(savedBudget);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const dirty = name.trim() !== category.name || (clean(budget) ?? '') !== savedBudget;

    async function save(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await put(`categories/${category.id}`, { name: name.trim(), monthly_budget: clean(budget) });
            changed();
            notify({ text: `Saved ${name.trim()}.` });
        } catch (problem) {
            setError(problem.fields?.name ?? problem.fields?.monthly_budget ?? problem.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <li>
            <form noValidate onSubmit={save}>
                <input aria-label="Category name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
                <label className="budget-input">
                    <span>{currency}</span>
                    <input inputMode="decimal" autoComplete="off" aria-label={`Monthly budget for ${category.name}`} placeholder="No limit"
                        value={budget} onChange={(event) => setBudget(event.target.value)} />
                </label>
                <span className="row-actions">
                    {dirty
                        ? <button type="submit" className="primary" disabled={busy}>Save</button>
                        : <button type="button" className="link danger" aria-label={`Delete ${category.name}`} onClick={onRemove}>Delete</button>}
                </span>
                {error && <p className="error" role="alert">{error}</p>}
            </form>
        </li>
    );
}

function NewCategory() {
    const { changed, notify } = useApp();
    const [name, setName] = useState('');
    const [budget, setBudget] = useState('');
    const [errors, setErrors] = useState({});

    async function add(event) {
        event.preventDefault();
        try {
            const saved = await post('categories', { name: name.trim(), monthly_budget: clean(budget) });
            setName('');
            setBudget('');
            setErrors({});
            changed();
            notify({ text: `Added ${saved.name}.` });
        } catch (problem) {
            setErrors(Object.keys(problem.fields ?? {}).length ? problem.fields : { name: problem.message });
        }
    }

    return (
        <form className="new-category" noValidate onSubmit={add}>
            <h2>Add a category</h2>
            <Field label="Name" error={errors.name}>
                {(props) => <input {...props} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />}
            </Field>
            <Field label={`Monthly budget (${currency}, optional)`} error={errors.monthly_budget}>
                {(props) => <input {...props} inputMode="decimal" autoComplete="off" value={budget} onChange={(event) => setBudget(event.target.value)} />}
            </Field>
            <button type="submit">Add category</button>
        </form>
    );
}

function RemoveCategory({ category, onClose }) {
    const { categories, changed, notify } = useApp();
    const others = categories.filter((other) => other.id !== category.id);
    const count = category.expenses_count;
    const [moveTo, setMoveTo] = useState('');
    const [error, setError] = useState('');

    async function remove(event) {
        event.preventDefault();
        try {
            await del(`categories/${category.id}`, { move_to: moveTo ? Number(moveTo) : null });
            changed();
            notify({ text: `Deleted ${category.name}.` });
            onClose();
        } catch (problem) {
            setError(problem.fields?.move_to ?? problem.message);
        }
    }

    return (
        <Dialog title={`Delete ${category.name}?`} onClose={onClose}>
            <form noValidate onSubmit={remove}>
                {count > 0 ? (
                    <Field label={`Move its ${number(count)} ${count === 1 ? 'expense' : 'expenses'} to`} error={error}>
                        {(props) => (
                            <select {...props} value={moveTo} onChange={(event) => setMoveTo(event.target.value)}>
                                <option value="" disabled>Choose a category</option>
                                {others.map((other) => <option key={other.id} value={other.id}>{other.name}</option>)}
                            </select>
                        )}
                    </Field>
                ) : (
                    <>
                        <p>No expenses use this category.</p>
                        {error && <p className="error" role="alert">{error}</p>}
                    </>
                )}
                <div className="actions">
                    <button type="submit" className="danger">{count > 0 ? 'Move and delete' : 'Delete category'}</button>
                    <button type="button" className="link" onClick={onClose}>Cancel</button>
                </div>
            </form>
        </Dialog>
    );
}
