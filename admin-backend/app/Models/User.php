<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $fillable = [
        'username',  // 🔥 اضافه شد
        'mobile',
        'password',
        'name',
        'email',
        'avatar',
        'has_password',
        'is_admin',
        'permission_id',
        'notifications_count',
        'inbox_count',
        'last_login',
    ];

    public function permission()
    {
        return $this->belongsTo(Permission::class);
    }

    public function getAllowedMenus(): array
    {
        if ($this->is_admin) {
            return ['dashboard', 'customers', 'packages', 'support', 'employees', 'marketing', 'finance', 'settings'];
        }

        return $this->permission?->menus ?? [];
    }
}