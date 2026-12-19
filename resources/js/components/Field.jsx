import { useId } from 'react';

/** A labelled input with its error message underneath. */
export default function Field({ label, error, hint, children }) {
    const id = useId();
    const message = error || hint;
    return (
        <div className={error ? 'field has-error' : 'field'}>
            <label htmlFor={id}>{label}</label>
            {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': message ? `${id}-note` : undefined })}
            {message && <p id={`${id}-note`} className={error ? 'error' : 'hint'}>{message}</p>}
        </div>
    );
}
