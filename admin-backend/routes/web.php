<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'service' => 'WoocaPlus admin API',
        'status' => 'ok',
    ]);
});
