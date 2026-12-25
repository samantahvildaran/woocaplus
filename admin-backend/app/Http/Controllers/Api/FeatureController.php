<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Feature;
use Illuminate\Http\Request;

class FeatureController extends Controller
{
  // GET /api/features
  public function index(Request $request)
  {
    $query = Feature::query();

    if ($request->filled('q')) {
      $search = $request->q;
      $query->where(function ($q) use ($search) {
        $q->where('name', 'like', "%{$search}%")
          ->orWhere('description', 'like', "%{$search}%");
      });
    }

    if ($request->filled('category') && $request->category !== 'all') {
      $query->where('category', $request->category);
    }

    if ($request->filled('isActive') && $request->isActive !== 'all') {
      $query->where('is_active', $request->isActive === 'true');
    }

    $sortBy = $request->sortBy ?? 'created_at';
    $sortDir = $request->sortDir ?? 'desc';
    $query->orderBy($sortBy, $sortDir);

    $features = $query->get()->map(function ($feature) {
      return [
        'id' => $feature->id,
        'name' => $feature->name,
        'description' => $feature->description,
        'category' => $feature->category,
        'isActive' => $feature->is_active,
        'usageCount' => $feature->usage_count,
        'createdAt' => $feature->created_at,
        'updatedAt' => $feature->updated_at,
      ];
    });

    return response()->json([
      'success' => true,
      'data' => $features,
      'total' => $features->count(),
    ]);
  }

  // POST /api/features
  public function store(Request $request)
  {
    $request->validate([
      'name' => 'required|string|unique:features,name',
      'description' => 'required|string',
      'category' => 'nullable|string',
      'isActive' => 'nullable|boolean',
    ]);

    $feature = Feature::create([
      'name' => trim($request->name),
      'description' => trim($request->description),
      'category' => $request->category ?? 'core',
      'is_active' => $request->isActive ?? true,
    ]);

    return response()->json([
      'success' => true,
      'message' => 'ویژگی با موفقیت ثبت شد',
      'data' => ['id' => $feature->id, 'name' => $feature->name],
    ], 201);
  }

  // GET /api/features/{id}
  public function show($id)
  {
    $feature = Feature::findOrFail($id);

    return response()->json([
      'success' => true,
      'data' => [
        'id' => $feature->id,
        'name' => $feature->name,
        'description' => $feature->description,
        'category' => $feature->category,
        'isActive' => $feature->is_active,
        'usageCount' => $feature->usage_count,
        'createdAt' => $feature->created_at,
        'updatedAt' => $feature->updated_at,
      ],
    ]);
  }

  // PUT /api/features/{id}
  public function update(Request $request, $id)
  {
    $feature = Feature::findOrFail($id);

    $request->validate([
      'name' => 'sometimes|string|unique:features,name,' . $feature->id,
      'description' => 'sometimes|string',
      'category' => 'sometimes|string',
      'isActive' => 'sometimes|boolean',
    ]);

    $updateData = [];
    if ($request->has('name')) $updateData['name'] = trim($request->name);
    if ($request->has('description')) $updateData['description'] = trim($request->description);
    if ($request->has('category')) $updateData['category'] = $request->category;
    if ($request->has('isActive')) $updateData['is_active'] = $request->isActive;

    $feature->update($updateData);

    return response()->json([
      'success' => true,
      'message' => 'ویژگی با موفقیت به‌روزرسانی شد',
      'data' => ['id' => $feature->id, 'name' => $feature->name],
    ]);
  }

  // DELETE /api/features/{id}
  public function destroy($id)
  {
    $feature = Feature::findOrFail($id);

    $packagesUsing = $feature->packages()->count();

    if ($packagesUsing > 0) {
      return response()->json([
        'success' => false,
        'error' => "این ویژگی در {$packagesUsing} پکیج استفاده شده است",
      ], 400);
    }

    $feature->delete();

    return response()->json([
      'success' => true,
      'message' => 'ویژگی با موفقیت حذف شد',
    ]);
  }
}