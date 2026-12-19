<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\SummaryController;
use Illuminate\Support\Facades\Route;

/*
 | The API lives in the web routes so it uses Laravel's normal login session
 | and CSRF protection. React is served from the same address, so no tokens
 | or CORS settings are needed.
 */
Route::prefix('api')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('summary', SummaryController::class);
        Route::get('expenses/export', [ExpenseController::class, 'export']);
        Route::apiResource('expenses', ExpenseController::class)->except('show');
        Route::apiResource('categories', CategoryController::class)->except('show');
    });

    Route::fallback(fn () => abort(404));
});

// Every other address is a React page.
Route::view('/{any?}', 'app')->where('any', '(?!api(/|$)).*');
