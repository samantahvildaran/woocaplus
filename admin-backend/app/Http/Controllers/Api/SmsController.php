<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class SmsController extends Controller
{
  // POST /api/actions/sms
  public function send(Request $request)
  {
    $request->validate([
      'filters' => 'nullable|array',
      'count' => 'nullable|integer',
    ]);

    $listId = 'sms-' . now()->timestamp;

    return response()->json([
      'ok' => true,
      'listId' => $listId,
      'estimated' => $request->count ?? 0,
      'filters' => $request->filters,
    ]);
  }
}