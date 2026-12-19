<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    public const STARTERS = [
        'Groceries',
        'Eating out',
        'Transport',
        'Rent',
        'Electricity, water and internet',
        'Mobile top-up',
        'Health',
        'Education',
        'Shopping',
        'Festivals and gifts',
        'Other',
    ];

    protected $fillable = ['name', 'monthly_budget'];

    protected $hidden = ['user_id', 'created_at', 'updated_at'];

    protected function casts(): array
    {
        return ['monthly_budget' => 'decimal:2'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
