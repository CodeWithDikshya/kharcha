<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SummaryController extends Controller
{
    /** How far back the graph goes. */
    private const MONTHS = 12;

    private const WEEKS = 12;

    /** Everything the month page needs, in one request. */
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);

        $user = $request->user();
        $today = Carbon::today();
        $start = $request->filled('month')
            ? Carbon::createFromFormat('!Y-m', $request->query('month'))
            : $today->copy()->startOfMonth();
        $end = $start->copy()->endOfMonth();
        $isCurrent = $start->isSameMonth($today);

        $days = $user->expenses()
            ->whereBetween('spent_on', [$start->toDateString(), $end->toDateString()])
            ->selectRaw('spent_on, SUM(amount) AS total, COUNT(*) AS entries')
            ->groupBy('spent_on')
            ->orderBy('spent_on')
            ->toBase()
            ->get()
            ->map(fn ($row) => [
                'date' => substr($row->spent_on, 0, 10),
                'total' => (float) $row->total,
                'count' => (int) $row->entries,
            ]);

        $thisMonth = fn ($query) => $query
            ->whereBetween('spent_on', [$start->toDateString(), $end->toDateString()]);

        $categories = $user->categories()
            ->withSum(['expenses as total' => $thisMonth], 'amount')
            ->orderBy('name')
            ->get()
            ->map(fn ($category) => [
                'id' => $category->id,
                'name' => $category->name,
                'budget' => $category->monthly_budget === null ? null : (float) $category->monthly_budget,
                'total' => (float) $category->total,
            ]);

        // A month in progress is compared with the same number of days last month.
        $previousStart = $start->copy()->subMonthNoOverflow();
        $previousEnd = $previousStart->copy()->endOfMonth();
        if ($isCurrent && $today->day < $previousEnd->day) {
            $previousEnd = $previousStart->copy()->day($today->day);
        }
        $previous = $user->expenses()
            ->whereBetween('spent_on', [$previousStart->toDateString(), $previousEnd->toDateString()])
            ->sum('amount');

        $firstMonth = $start->copy()->subMonthsNoOverflow(self::MONTHS - 1);
        $byMonth = $user->expenses()
            ->whereBetween('spent_on', [$firstMonth->toDateString(), $end->toDateString()])
            ->selectRaw("DATE_FORMAT(spent_on, '%Y-%m') AS month, SUM(amount) AS total")
            ->groupBy('month')
            ->toBase()
            ->pluck('total', 'month');

        $months = [];
        for ($month = $firstMonth->copy(); $month <= $start; $month->addMonthNoOverflow()) {
            $key = $month->format('Y-m');
            $months[] = ['month' => $key, 'total' => (float) ($byMonth[$key] ?? 0)];
        }

        return response()->json([
            'month' => $start->format('Y-m'),
            'today' => $today->toDateString(),
            'is_current' => $isCurrent,
            'total' => round($days->sum('total'), 2),
            'count' => $days->sum('count'),
            'previous_total' => (float) $previous,
            'days' => $days,
            'categories' => $categories,
            'weeks' => $this->weeks($user, $isCurrent ? $today : $end, $today),
            'months' => $months,
        ]);
    }

    /** Totals for the weeks (Sunday to Saturday) up to and including the given day. */
    private function weeks(User $user, Carbon $until, Carbon $today): array
    {
        $last = $until->copy()->startOfWeek(Carbon::SUNDAY);
        $first = $last->copy()->subWeeks(self::WEEKS - 1);

        $byDay = $user->expenses()
            ->whereBetween('spent_on', [$first->toDateString(), $last->copy()->addDays(6)->toDateString()])
            ->selectRaw('spent_on, SUM(amount) AS total')
            ->groupBy('spent_on')
            ->toBase()
            ->get();

        $weeks = [];
        for ($start = $first->copy(); $start <= $last; $start->addWeek()) {
            $from = $start->toDateString();
            $to = $start->copy()->addDays(6)->toDateString();
            $weeks[] = [
                'start' => $from,
                'end' => $to,
                'total' => round((float) $byDay->whereBetween('spent_on', [$from, $to])->sum('total'), 2),
                'in_progress' => $to >= $today->toDateString(),
            ];
        }

        return $weeks;
    }
}
