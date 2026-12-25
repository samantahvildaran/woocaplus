<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Package;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PackageController extends Controller
{
  // GET /api/packages
  public function index(Request $request)
  {
    $query = Package::query();

    // Status filter
    if ($request->filled('status') && $request->status !== 'all') {
      $query->where('status', $request->status);
    }

    // Search
    if ($request->filled('q')) {
      $search = $request->q;
      $query->where(function ($q) use ($search) {
        $q->where('name', 'like', "%{$search}%")
          ->orWhere('description', 'like', "%{$search}%")
          ->orWhere('slug', 'like', "%{$search}%");
      });
    }

    // Sort
    $sortBy = in_array($request->sortBy, ['name', 'price', 'duration', 'customers_count', 'total_revenue', 'created_at'])
      ? $request->sortBy
      : 'created_at';
    $sortDir = $request->sortDir === 'asc' ? 'asc' : 'desc';
    $query->orderBy($sortBy, $sortDir);

    $packages = $query->get()->map(function ($pkg) {
      return [
        'id' => $pkg->id,
        'name' => $pkg->name,
        'slug' => $pkg->slug,
        'price' => (int) $pkg->price,           // 🔥 integer بدون اعشار
        'duration' => (int) $pkg->duration,
        'description' => $pkg->description,
        'features' => $pkg->features ?? [],
        'color' => $pkg->color ?? '#3b82f6',
        'icon' => $pkg->icon ?? 'package',
        'status' => $pkg->status ?? 'فعال',
        'customersCount' => (int) ($pkg->customers_count ?? 0),
        'totalRevenue' => (int) ($pkg->total_revenue ?? 0),  // 🔥 integer
        'isPopular' => (bool) ($pkg->is_popular ?? false),
        'createdAt' => $pkg->created_at,
        'updatedAt' => $pkg->updated_at,
      ];
    });

    return response()->json([
      'success' => true,
      'data' => $packages,
      'total' => $packages->count(),
    ]);
  }

  // POST /api/packages
  public function store(Request $request)
  {
    $request->validate([
      'name' => 'required|string|max:255',
      'description' => 'required|string',
      'price' => 'required|numeric|min:0',
      'duration' => 'required|integer|min:1',
      'features' => 'nullable|array',
      'color' => 'nullable|string',
      'icon' => 'nullable|string',
      'status' => 'nullable|string',
      'isPopular' => 'nullable|boolean',
    ]);

    // Generate unique slug
    $baseSlug = mb_strtolower($request->name);
    $baseSlug = preg_replace('/\s+/', '-', $baseSlug);
    $baseSlug = preg_replace('/[^\x{0600}-\x{06FF}a-z0-9-]/u', '', $baseSlug);

    $slug = $baseSlug;
    $counter = 1;

    while (Package::where('slug', $slug)->exists()) {
      $slug = $baseSlug . '-' . $counter++;
    }

    $package = Package::create([
      'name' => $request->name,
      'slug' => $slug,
      'price' => $request->price ?? 0,
      'duration' => $request->duration ?? 30,
      'description' => $request->description,
      'features' => $request->features ?? [],
      'color' => $request->color ?? '#3b82f6',
      'icon' => $request->icon ?? 'package',
      'status' => $request->status ?? 'فعال',
      'customers_count' => 0,
      'total_revenue' => 0,
      'is_popular' => $request->isPopular ?? false,
    ]);

    return response()->json([
      'success' => true,
      'message' => 'پکیج با موفقیت ثبت شد',
      'data' => [
        'id' => $package->id,
        'slug' => $package->slug,
        'name' => $package->name,
      ],
    ], 201);
  }

  // GET /api/packages/{id}
  public function show($id)
  {
    $pkg = Package::findOrFail($id);

    return response()->json([
      'success' => true,
      'data' => [
        'id' => $pkg->id,
        'name' => $pkg->name,
        'slug' => $pkg->slug,
        'price' => (int) $pkg->price,             // 🔥 integer
        'duration' => (int) $pkg->duration,
        'description' => $pkg->description,
        'features' => $pkg->features ?? [],
        'color' => $pkg->color ?? '#3b82f6',
        'icon' => $pkg->icon ?? 'package',
        'status' => $pkg->status ?? 'فعال',
        'customersCount' => (int) ($pkg->customers_count ?? 0),
        'totalRevenue' => (int) ($pkg->total_revenue ?? 0),  // 🔥 integer
        'isPopular' => (bool) ($pkg->is_popular ?? false),
        'createdAt' => $pkg->created_at,
        'updatedAt' => $pkg->updated_at,
      ],
    ]);
  }

  // PUT /api/packages/{id}
  public function update(Request $request, $id)
  {
    $pkg = Package::findOrFail($id);

    $request->validate([
      'name' => 'sometimes|string|max:255',
      'description' => 'sometimes|string',
      'price' => 'sometimes|numeric|min:0',
      'duration' => 'sometimes|integer|min:1',
      'features' => 'nullable|array',
      'color' => 'nullable|string',
      'icon' => 'nullable|string',
      'status' => 'nullable|string',
      'isPopular' => 'nullable|boolean',
    ]);

    $updateData = [];

    if ($request->has('name')) $updateData['name'] = $request->name;
    if ($request->has('description')) $updateData['description'] = $request->description;
    if ($request->has('price')) $updateData['price'] = $request->price;
    if ($request->has('duration')) $updateData['duration'] = $request->duration;
    if ($request->has('features')) $updateData['features'] = $request->features;
    if ($request->has('color')) $updateData['color'] = $request->color;
    if ($request->has('icon')) $updateData['icon'] = $request->icon;
    if ($request->has('status')) $updateData['status'] = $request->status;
    if ($request->has('isPopular')) $updateData['is_popular'] = $request->isPopular;

    $pkg->update($updateData);

    return response()->json([
      'success' => true,
      'message' => 'پکیج با موفقیت به‌روزرسانی شد',
      'data' => [
        'id' => $pkg->id,
        'name' => $pkg->name,
      ],
    ]);
  }

  // DELETE /api/packages/{id}
  public function destroy($id)
  {
    $pkg = Package::findOrFail($id);

    // Check if package has customers
    $customersCount = Customer::where('package_id', $id)->count();

    if ($customersCount > 0) {
      return response()->json([
        'success' => false,
        'error' => "این پکیج دارای {$customersCount} مشتری است. ابتدا مشتریان را به پکیج دیگری منتقل کنید.",
      ], 400);
    }

    $pkg->delete();

    return response()->json([
      'success' => true,
      'message' => 'پکیج با موفقیت حذف شد',
    ]);
  }
}