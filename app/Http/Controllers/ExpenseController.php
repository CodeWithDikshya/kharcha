<?php

namespace App\Http\Controllers;

use App\Http\Requests\ExpenseRequest;
use App\Models\Expense;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExpenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = $this->filtered($request);
        $total = (float) (clone $query)->sum('amount');

        $page = $query->orderByDesc('spent_on')->orderByDesc('id')->paginate(50);

        return response()->json([
            'data' => $page->items(),
            'total' => $total,
            'count' => $page->total(),
            'page' => $page->currentPage(),
            'last_page' => $page->lastPage(),
        ]);
    }

    public function store(ExpenseRequest $request): JsonResponse
    {
        return response()->json($request->user()->expenses()->create($request->validated()), 201);
    }

    public function update(ExpenseRequest $request, Expense $expense): JsonResponse
    {
        $this->authorizeOwner($request, $expense);
        $expense->update($request->validated());

        return response()->json($expense);
    }

    public function destroy(Request $request, Expense $expense): Response
    {
        $this->authorizeOwner($request, $expense);
        $expense->delete();

        return response()->noContent();
    }

    /** Download the filtered list as a CSV file that opens in Excel. */
    public function export(Request $request): StreamedResponse
    {
        $query = $this->filtered($request)->with('category')->orderBy('spent_on')->orderBy('id');
        $name = 'expenses-'.($request->query('month') ?: 'all').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\u{FEFF}"); // lets Excel read Nepali text correctly
            fputcsv($out, ['Date', 'Category', 'Amount', 'Paid with', 'Note'], escape: '');

            foreach ($query->lazy() as $expense) {
                fputcsv($out, [
                    $expense->spent_on->format('Y-m-d'),
                    $this->cell($expense->category->name),
                    $expense->amount,
                    Expense::PAYMENT_METHODS[$expense->payment_method] ?? $expense->payment_method,
                    $this->cell((string) $expense->note),
                ], escape: '');
            }

            fclose($out);
        }, $name, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function filtered(Request $request): HasMany
    {
        $filters = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'category_id' => ['nullable', 'integer'],
            'payment_method' => ['nullable', Rule::in(array_keys(Expense::PAYMENT_METHODS))],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $query = $request->user()->expenses();

        if ($month = $filters['month'] ?? null) {
            $start = Carbon::createFromFormat('!Y-m', $month);
            $query->whereBetween('spent_on', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()]);
        }
        if ($date = $filters['date'] ?? null) {
            $query->where('spent_on', $date);
        }
        if ($category = $filters['category_id'] ?? null) {
            $query->where('category_id', $category);
        }
        if ($method = $filters['payment_method'] ?? null) {
            $query->where('payment_method', $method);
        }
        if ($search = $filters['q'] ?? null) {
            $query->where('note', 'like', '%'.addcslashes($search, '%_\\').'%');
        }

        return $query;
    }

    /** Stop a note that starts with = + - or @ from running as a formula. */
    private function cell(string $text): string
    {
        return preg_match('/^[=+\-@\t\r]/', $text) ? "'".$text : $text;
    }

    private function authorizeOwner(Request $request, Expense $expense): void
    {
        abort_unless($expense->user_id === $request->user()->id, 404);
    }
}
