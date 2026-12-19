<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Optional sample account, so you can look around with data in place.
 * Log in with demo@example.com and the password "password".
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::where('email', 'demo@example.com')->first()?->expenses()->delete();
        User::where('email', 'demo@example.com')->delete();

        $user = User::create([
            'name' => 'Demo',
            'email' => 'demo@example.com',
            'password' => 'password',
        ]);
        $user->addStarterCategories();
        $ids = $user->categories()->pluck('id', 'name');

        foreach ([
            'Groceries' => 14000, 'Eating out' => 5000, 'Transport' => 4000,
            'Rent' => 18000, 'Mobile top-up' => 800, 'Shopping' => 6000,
        ] as $name => $budget) {
            $user->categories()->where('name', $name)->update(['monthly_budget' => $budget]);
        }

        // [category, note, lowest, highest, paid with, chance per day in %]
        $habits = [
            ['Groceries', 'Vegetables', 180, 650, 'cash', 45],
            ['Groceries', 'Rice, dal and oil', 1200, 2600, 'esewa', 8],
            ['Eating out', 'Momo', 150, 420, 'cash', 22],
            ['Eating out', 'Tea and snacks', 60, 180, 'cash', 35],
            ['Transport', 'Bus fare', 25, 80, 'cash', 50],
            ['Transport', 'Petrol', 500, 1000, 'khalti', 9],
            ['Mobile top-up', 'Data pack', 100, 300, 'esewa', 7],
            ['Health', 'Pharmacy', 150, 900, 'cash', 4],
            ['Shopping', 'Clothes', 900, 3200, 'card', 4],
            ['Festivals and gifts', 'Gift', 500, 2500, 'cash', 3],
        ];
        // [category, note, amount, paid with, day of month]
        $monthly = [
            ['Rent', 'Room rent', 18000, 'bank', 2],
            ['Electricity, water and internet', 'Internet', 1250, 'esewa', 5],
            ['Electricity, water and internet', 'Electricity bill', 1430, 'khalti', 12],
        ];

        mt_srand(7);
        $today = Carbon::today();
        $rows = [];

        for ($day = $today->copy()->startOfMonth()->subMonthsNoOverflow(11); $day <= $today; $day->addDay()) {
            foreach ($monthly as [$category, $note, $amount, $method, $on]) {
                if ($day->day === $on) {
                    $rows[] = [$category, $note, $amount, $method, $day->toDateString()];
                }
            }
            foreach ($habits as [$category, $note, $low, $high, $method, $chance]) {
                if (mt_rand(1, 100) <= $chance) {
                    $rows[] = [$category, $note, round(mt_rand($low, $high) / 5) * 5, $method, $day->toDateString()];
                }
            }
        }

        $user->expenses()->createMany(array_map(fn ($row) => [
            'category_id' => $ids[$row[0]],
            'note' => $row[1],
            'amount' => $row[2],
            'payment_method' => $row[3],
            'spent_on' => $row[4],
        ], $rows));
    }
}
