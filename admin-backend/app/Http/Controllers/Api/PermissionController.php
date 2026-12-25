<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
  public function index()
  {
    $permissions = Permission::all();
    return response()->json([
      'success' => true,
      'data' => $permissions,
    ]);
  }

  public function store(Request $request)
  {
    $request->validate([
      'name' => 'required|string|unique:permissions,name',
      'menus' => 'required|array|min:1',
    ]);

    $permission = Permission::create([
      'name' => $request->name,
      'menus' => $request->menus,
    ]);

    return response()->json([
      'success' => true,
      'data' => $permission,
    ], 201);
  }

  public function update(Request $request, $id)
  {
    $permission = Permission::findOrFail($id);

    $request->validate([
      'name' => 'sometimes|string|unique:permissions,name,' . $id,
      'menus' => 'sometimes|array|min:1',
    ]);

    if ($request->has('name')) $permission->name = $request->name;
    if ($request->has('menus')) $permission->menus = $request->menus;
    $permission->save();

    return response()->json([
      'success' => true,
      'data' => $permission,
    ]);
  }

  public function destroy($id)
  {
    $permission = Permission::findOrFail($id);
    $permission->delete();

    return response()->json(['success' => true]);
  }
}