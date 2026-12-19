<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => [
                'required', 'string', 'max:60',
                Rule::unique('categories', 'name')
                    ->where('user_id', $this->user()->id)
                    ->ignore($this->route('category')),
            ],
            'monthly_budget' => ['nullable', 'numeric', 'decimal:0,2', 'min:1', 'max:9999999999'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Give the category a name.',
            'name.unique' => 'You already have a category with this name.',
            'name.max' => 'Keep the name under 60 characters.',
            'monthly_budget.numeric' => 'Enter the budget as a number, or leave it empty.',
            'monthly_budget.decimal' => 'Use at most two decimal places.',
            'monthly_budget.min' => 'Enter 1 or more, or leave it empty for no budget.',
            'monthly_budget.max' => 'That budget is too large.',
        ];
    }
}
