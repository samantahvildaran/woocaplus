<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
  protected $fillable = [
    'name',
    'slug',
    'email',
    'mobile',
    'person_type',
    'company_name',
    'postal_code',
    'province',
    'city',
    'address',
    'website_url',
    'gender',
    'birth_date',
    'package_id',
    'package_name',
    'package_price',
    'purchase_date',
    'activation_date',
    'payment_status',
    'system_status',
    'avatar_urls',
    'link',
  ];

  protected $casts = [
    'avatar_urls' => 'array',
    'purchase_date' => 'date',
    'activation_date' => 'date',
    'birth_date' => 'date',
    'package_price' => 'decimal:2',
  ];

  public function package()
  {
    return $this->belongsTo(Package::class);
  }
}