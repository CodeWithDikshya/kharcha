<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_registering_adds_starter_categories_and_leaves_login_to_the_user(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Asha', 'email' => 'asha@example.com', 'password' => 'longenough',
        ])->assertCreated()->assertJsonPath('user.name', 'Asha');

        $this->assertGuest();

        $this->postJson('/api/login', ['email' => 'asha@example.com', 'password' => 'longenough'])->assertOk();
        $this->getJson('/api/categories')->assertOk()->assertJsonCount(count(Category::STARTERS));
    }

    public function test_registering_rejects_a_used_email_and_a_short_password(): void
    {
        User::factory()->create(['email' => 'asha@example.com']);

        $this->postJson('/api/register', [
            'name' => 'Asha', 'email' => 'asha@example.com', 'password' => 'short',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_and_logout(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertGuest();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk();
        $this->assertAuthenticatedAs($user);

        $this->postJson('/api/logout')->assertNoContent();
        $this->assertGuest();
    }

    public function test_guests_cannot_read_anything(): void
    {
        foreach (['summary', 'expenses', 'categories', 'expenses/export'] as $path) {
            $this->getJson("/api/{$path}")->assertUnauthorized();
        }
        $this->getJson('/api/me')->assertOk()->assertJsonPath('user', null);
        $this->withoutVite()->get('/budgets')->assertOk()->assertSee('appConfig');
        $this->getJson('/api/nothing-here')->assertNotFound();
    }
}
