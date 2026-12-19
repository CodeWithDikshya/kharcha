import { useEffect, useRef } from 'react';

/** The browser's own <dialog>: it traps focus and closes on Escape. */
export default function Dialog({ title, onClose, children }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog.open) dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label={title}
            onCancel={(event) => { event.preventDefault(); onClose(); }}
            onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}
        >
            <div className="dialog-body">
                <h2>{title}</h2>
                {children}
            </div>
        </dialog>
    );
}
