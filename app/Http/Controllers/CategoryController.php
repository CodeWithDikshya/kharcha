<?php

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->categories()->withCount('expenses')->orderBy('name')->get()
        );
    }

    public function store(CategoryRequest $request): JsonResponse
    {
        $category = $request->user()->categories()->create($request->validated());

        return response()->json($category->loadCount('expenses'), 201);
    }

    public function update(CategoryRequest $request, Category $category): JsonResponse
    {
        $this->authorizeOwner($request, $category);
        $category->update($request->validated());

        return response()->json($category->loadCount('expenses'));
    }

    /** Delete a category. If it holds expenses, "move_to" says where they go. */
    public function destroy(Request $request, Category $category): Response
    {
        $this->authorizeOwner($request, $category);

        $data = $request->validate([
            'move_to' => [
                Rule::requiredIf(fn () => $category->expenses()->exists()),
                'nullable', 'integer',
                Rule::notIn([$category->id]),
                Rule::exists('categories', 'id')->where('user_id', $request->user()->id),
            ],
        ], [
            'move_to.required' => 'This category has expenses. Choose a category to move them to.',
            'move_to.*' => 'Choose a different category from the list.',
        ]);

        DB::transaction(function () use ($category, $data) {
            if ($data['move_to'] ?? null) {
                $category->expenses()->update(['category_id' => $data['move_to']]);
            }
            $category->delete();
        });

        return response()->noContent();
    }

    private function authorizeOwner(Request $request, Category $category): void
    {
        abort_unless($category->user_id === $request->user()->id, 404);
    }
}
