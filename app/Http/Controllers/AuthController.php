<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()?->only('id', 'name', 'email')]);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', Password::min(8)],
        ], [
            'name.required' => 'Enter your name.',
            'email.required' => 'Enter your email.',
            'email.email' => 'Enter a valid email, such as name@example.com.',
            'email.unique' => 'An account with this email already exists. Log in instead.',
            'password.required' => 'Choose a password.',
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::create($data);
            $user->addStarterCategories();

            return $user;
        });

        return response()->json(['user' => $user->only('id', 'name', 'email')], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'Enter your email.',
            'email.email' => 'Enter a valid email, such as name@example.com.',
            'password.required' => 'Enter your password.',
        ]);

        if (! Auth::attempt($credentials, remember: true)) {
            throw ValidationException::withMessages([
                'email' => 'That email and password don’t match an account.',
            ]);
        }

        $request->session()->regenerate();

        return response()->json(['user' => $request->user()->only('id', 'name', 'email')]);
    }

    public function logout(Request $request): Response
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
