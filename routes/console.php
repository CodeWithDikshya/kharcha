<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;

Artisan::command('user:password {email}', function (string $email) {
    $user = User::where('email', $email)->first();

    if (! $user) {
        $this->error("No account uses {$email}.");

        return 1;
    }

    $password = (string) $this->secret('New password (at least 8 characters)');

    if (mb_strlen($password) < 8) {
        $this->error('The password needs at least 8 characters. Nothing was changed.');

        return 1;
    }

    $user->update(['password' => $password]);
    $this->info("Password changed for {$email}.");

    return 0;
})->purpose('Set a new password for an account');
