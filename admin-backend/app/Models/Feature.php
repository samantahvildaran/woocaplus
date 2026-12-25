<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Feature extends Model
{
  protected $fillable = [
    'name',
    'description',
    'category',
    'is_active',
    'usage_count',
  ];

  protected $casts = [
    'is_active' => 'boolean',
  ];

  public function packages()
  {
    return $this->belongsToMany(Package::class, 'package_feature');
  }
}