<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    /** Stored value => label shown on screen. */
    public const PAYMENT_METHODS = [
        'cash' => 'Cash',
        'esewa' => 'eSewa',
        'khalti' => 'Khalti',
        'bank' => 'Bank transfer',
        'card' => 'Card',
    ];

    protected $fillable = ['category_id', 'amount', 'spent_on', 'payment_method', 'note'];

    protected $hidden = ['user_id', 'created_at', 'updated_at'];

    protected function casts(): array
    {
        return [
            'category_id' => 'integer',
            'amount' => 'decimal:2',
            'spent_on' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
