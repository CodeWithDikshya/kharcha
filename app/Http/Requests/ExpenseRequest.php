<?php

namespace App\Http\Requests;

use App\Models\Expense;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExpenseRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where('user_id', $this->user()->id)],
            'spent_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:2000-01-01', 'before_or_equal:today'],
            'payment_method' => ['required', Rule::in(array_keys(Expense::PAYMENT_METHODS))],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'amount.required' => 'Enter the amount you spent.',
            'amount.numeric' => 'Enter the amount as a number, such as 450 or 99.50.',
            'amount.decimal' => 'Use at most two decimal places.',
            'amount.min' => 'The amount must be more than zero.',
            'amount.max' => 'That amount is too large.',
            'category_id.required' => 'Choose a category.',
            'category_id.exists' => 'Choose a category from the list.',
            'spent_on.required' => 'Choose the date you spent it.',
            'spent_on.date_format' => 'Choose a valid date.',
            'spent_on.after_or_equal' => 'The date must be in the year 2000 or later.',
            'spent_on.before_or_equal' => 'The date can’t be in the future.',
            'note.max' => 'Keep the note under 255 characters.',
        ];
    }
}
