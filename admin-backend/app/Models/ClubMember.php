<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClubMember extends Model
{
    protected $fillable = [
        'customer_id',
        'full_name',
        'profile_url',
        'mobile',
        'email',
        'code',
        'level',
        'total_points',
        'usable_points',
        'last_purchase_date',
        'last_purchase_amount',
        'status',
        'avatar_url',
        'national_id',
        'birth_date',
        'gender',
        'address',
        'postal_code',
        'province',
    ];

    protected $casts = [
        'last_purchase_date' => 'date',
        'birth_date' => 'date',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }
}