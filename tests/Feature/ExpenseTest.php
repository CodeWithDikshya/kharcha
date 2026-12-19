<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class ExpenseTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Category $food;

    private Category $travel;

    protected function setUp(): void
    {
        parent::setUp();

        Carbon::setTestNow('2026-03-30 09:00:00');
        $this->user = User::factory()->create();
        $this->food = $this->user->categories()->create(['name' => 'Food', 'monthly_budget' => 1000]);
        $this->travel = $this->user->categories()->create(['name' => 'Travel']);
        $this->actingAs($this->user);
    }

    private function spend(string $date, float $amount, ?Category $category = null, array $extra = []): array
    {
        return $this->postJson('/api/expenses', [
            'amount' => $amount,
            'category_id' => ($category ?? $this->food)->id,
            'spent_on' => $date,
            'payment_method' => 'cash',
            'note' => null,
            ...$extra,
        ])->assertCreated()->json();
    }

    public function test_an_expense_can_be_added_changed_and_deleted(): void
    {
        $expense = $this->spend('2026-03-10', 99.5, extra: ['note' => 'मोमो']);
        $this->assertSame('99.50', $expense['amount']);
        $this->assertSame('2026-03-10', $expense['spent_on']);

        $this->putJson("/api/expenses/{$expense['id']}", [
            'amount' => 120, 'category_id' => $this->travel->id, 'spent_on' => '2026-03-11',
            'payment_method' => 'esewa', 'note' => 'Taxi',
        ])->assertOk()->assertJsonPath('amount', '120.00')->assertJsonPath('category_id', $this->travel->id);

        $this->deleteJson("/api/expenses/{$expense['id']}")->assertNoContent();
        $this->assertDatabaseCount('expenses', 0);
    }

    public function test_bad_input_is_rejected(): void
    {
        $theirs = User::factory()->create()->categories()->create(['name' => 'Food']);

        $this->postJson('/api/expenses', [
            'amount' => 0, 'category_id' => $theirs->id, 'spent_on' => '2026-03-31', 'payment_method' => 'gold',
        ])->assertUnprocessable()->assertJsonValidationErrors(['amount', 'category_id', 'spent_on', 'payment_method']);
    }

    public function test_other_peoples_records_are_out_of_reach(): void
    {
        $expense = $this->spend('2026-03-10', 50);
        $valid = ['amount' => 1, 'spent_on' => '2026-03-10', 'payment_method' => 'cash'];

        $other = User::factory()->create();
        $mine = $other->categories()->create(['name' => 'Mine']);
        $this->actingAs($other);

        $this->putJson("/api/expenses/{$expense['id']}", [...$valid, 'category_id' => $mine->id])->assertNotFound();
        $this->deleteJson("/api/expenses/{$expense['id']}")->assertNotFound();
        $this->putJson("/api/categories/{$this->food->id}", ['name' => 'Taken'])->assertNotFound();
        $this->deleteJson("/api/categories/{$this->food->id}", ['move_to' => $mine->id])->assertNotFound();
        $this->getJson('/api/expenses')->assertOk()->assertJsonPath('count', 0);
        $this->assertDatabaseHas('expenses', ['id' => $expense['id'], 'amount' => 50]);
    }

    public function test_the_list_can_be_filtered(): void
    {
        $this->spend('2026-02-28', 10, extra: ['note' => '100% juice']);
        $this->spend('2026-03-01', 20, extra: ['note' => 'Rice']);
        $this->spend('2026-03-30', 40, $this->travel, ['note' => 'Bus', 'payment_method' => 'card']);

        $this->getJson('/api/expenses')->assertJsonPath('count', 3)->assertJsonPath('total', 70);
        $this->getJson('/api/expenses?month=2026-03')->assertJsonPath('count', 2)->assertJsonPath('total', 60);
        $this->getJson('/api/expenses?date=2026-03-01')->assertJsonPath('total', 20);
        $this->getJson("/api/expenses?category_id={$this->travel->id}")->assertJsonPath('total', 40);
        $this->getJson('/api/expenses?payment_method=card')->assertJsonPath('total', 40);
        $this->getJson('/api/expenses?q=%25')->assertJsonPath('count', 1)->assertJsonPath('total', 10);
        $this->getJson('/api/expenses?month=banana')->assertUnprocessable();
    }

    public function test_the_summary_adds_up(): void
    {
        $this->spend('2026-01-31', 5);
        $this->spend('2026-02-01', 100);
        $this->spend('2026-02-28', 200);
        $this->spend('2026-03-01', 0.1);
        $this->spend('2026-03-01', 0.2);
        $this->spend('2026-03-30', 400, $this->travel);

        $this->getJson('/api/summary')->assertOk()
            ->assertJsonPath('month', '2026-03')
            ->assertJsonPath('is_current', true)
            ->assertJsonPath('total', 400.3)
            ->assertJsonPath('count', 3)
            ->assertJsonPath('previous_total', 300) // day 30 is past the end of February
            ->assertJsonPath('days.0', ['date' => '2026-03-01', 'total' => 0.3, 'count' => 2])
            ->assertJsonPath('categories.0.budget', 1000)
            ->assertJsonPath('categories.0.total', 0.3)
            ->assertJsonPath('categories.1.budget', null)
            ->assertJsonPath('categories.1.total', 400)
            ->assertJsonCount(12, 'months')
            ->assertJsonPath('months.0', ['month' => '2025-04', 'total' => 0])
            ->assertJsonPath('months.9', ['month' => '2026-01', 'total' => 5])
            ->assertJsonPath('months.11', ['month' => '2026-03', 'total' => 400.3])
            ->assertJsonCount(12, 'weeks')
            ->assertJsonPath('weeks.6', ['start' => '2026-02-22', 'end' => '2026-02-28', 'total' => 200, 'in_progress' => false])
            ->assertJsonPath('weeks.7.total', 0.3)
            ->assertJsonPath('weeks.11', ['start' => '2026-03-29', 'end' => '2026-04-04', 'total' => 400, 'in_progress' => true]);

        // A month in progress is compared with the same days of the month before.
        Carbon::setTestNow('2026-03-10 09:00:00');
        $this->getJson('/api/summary')->assertJsonPath('previous_total', 100);

        $this->getJson('/api/summary?month=2026-02')
            ->assertJsonPath('is_current', false)->assertJsonPath('total', 300)->assertJsonPath('previous_total', 5);
    }

    public function test_a_category_with_expenses_needs_somewhere_to_move_them(): void
    {
        $expense = $this->spend('2026-03-10', 50);

        $this->deleteJson("/api/categories/{$this->food->id}")->assertJsonValidationErrors('move_to');
        $this->deleteJson("/api/categories/{$this->food->id}", ['move_to' => $this->food->id])->assertJsonValidationErrors('move_to');
        $this->deleteJson("/api/categories/{$this->food->id}", ['move_to' => $this->travel->id])->assertNoContent();
        $this->assertDatabaseHas('expenses', ['id' => $expense['id'], 'category_id' => $this->travel->id]);
    }

    public function test_category_names_are_unique_per_person(): void
    {
        $this->postJson('/api/categories', ['name' => 'food'])->assertJsonValidationErrors('name');
        $this->putJson("/api/categories/{$this->food->id}", ['name' => 'Food', 'monthly_budget' => null])
            ->assertOk()->assertJsonPath('monthly_budget', null);
        $this->postJson('/api/categories', ['name' => 'Pets', 'monthly_budget' => 500])->assertCreated();
    }

    public function test_the_export_is_safe_to_open_in_a_spreadsheet(): void
    {
        $this->spend('2026-03-10', 50, extra: ['note' => '=1+1, "quoted"']);

        $csv = $this->get('/api/expenses/export?month=2026-03')->assertOk()
            ->assertDownload('expenses-2026-03.csv')->streamedContent();

        $this->assertStringContainsString('2026-03-10,Food,50.00,Cash,"\'=1+1, ""quoted"""', $csv);
    }
}
