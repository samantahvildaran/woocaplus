<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
  protected $fillable = ['name', 'menus'];

  protected $casts = [
    'menus' => 'array',
  ];

  public function users()
  {
    return $this->hasMany(User::class);
  }
}