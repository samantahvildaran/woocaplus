<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class CampaignController extends Controller
{
  private static $lastId = 1000;

  // POST /api/actions/campaign
  public function executeAction(Request $request)
  {
    $request->validate([
      'title' => 'nullable|string',
      'summary' => 'nullable|string',
      'filters' => 'nullable|array',
      'count' => 'nullable|integer',
    ]);

    self::$lastId++;

    $record = [
      'id' => self::$lastId,
      'title' => $request->title ?? 'کمپین-' . self::$lastId,
      'summary' => $request->summary ?? '',
      'filters' => $request->filters,
      'count' => $request->count,
      'createdAt' => now()->toISOString(),
    ];

    return response()->json([
      'ok' => true,
      'campaign' => $record,
    ]);
  }
}