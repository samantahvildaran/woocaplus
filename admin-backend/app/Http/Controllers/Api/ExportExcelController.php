<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Exports\SegmentExport;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class ExportExcelController extends Controller
{
  // POST /api/actions/export-excel
  public function export(Request $request)
  {
    $request->validate([
      'filters' => 'nullable|array',
      'rows' => 'nullable|array',
    ]);

    $filters = $request->filters ?? [];
    $rows = $request->rows ?? [
      ['name' => 'کاربر ۱', 'phone' => '09xxxxxxxxx', 'province' => $filters['province'][0] ?? 'نامشخص'],
      ['name' => 'کاربر ۲', 'phone' => '09yyyyyyyyy', 'province' => $filters['province'][0] ?? 'نامشخص'],
    ];

    return Excel::download(new SegmentExport($rows), 'segment.xlsx');
  }
}