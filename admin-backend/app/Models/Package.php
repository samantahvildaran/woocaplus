<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Package extends Model
{
  protected $fillable = [
    'name',
    'slug',
    'price',
    'duration',
    'description',
    'features',
    'color',
    'icon',
    'status',
    'customers_count',
    'total_revenue',
    'is_popular',
  ];

  protected $casts = [
    'features' => 'array',
    'is_popular' => 'boolean',
    'price' => 'decimal:2',
    'total_revenue' => 'decimal:2',
  ];

  public function customers()
  {
    return $this->hasMany(Customer::class);
  }

  public function features()
  {
    return $this->belongsToMany(Feature::class, 'package_feature');
  }
}