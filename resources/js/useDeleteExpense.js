import { del, post } from './api.js';
import { useApp } from './context.js';
import { money } from './format.js';

/** Delete at once, and offer Undo instead of asking "are you sure?". */
export default function useDeleteExpense() {
    const { changed, notify } = useApp();

    return async function deleteExpense(expense) {
        try {
            await del(`expenses/${expense.id}`);
        } catch (error) {
            notify({ text: error.message, bad: true });
            return false;
        }
        changed();
        notify({
            text: `Deleted ${money(expense.amount)}.`,
            action: {
                label: 'Undo',
                run: async () => {
                    const { id, ...fields } = expense;
                    try {
                        await post('expenses', fields);
                        changed();
                    } catch (error) {
                        notify({ text: error.message, bad: true });
                    }
                },
            },
        });
        return true;
    };
}
