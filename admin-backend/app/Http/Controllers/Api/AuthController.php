<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\IranPayamakService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

class AuthController extends Controller
{
  protected IranPayamakService $iranPayamak;

  public function __construct(IranPayamakService $iranPayamak)
  {
    $this->iranPayamak = $iranPayamak;
  }

  private function generateOtp(): string
  {
    return (string) random_int(1000, 9999);
  }

  private function blocked(string $key, int $maxAttempts = 3)
  {
    if (!RateLimiter::tooManyAttempts($key, $maxAttempts)) return null;
    $retryAfter = RateLimiter::availableIn($key);
    return response()->json([
      'message' => 'این شماره موقتاً مسدود است. پنج دقیقه دیگر تلاش کنید.',
      'retryAfter' => $retryAfter,
    ], 429);
  }

  private function checkSmsSendLimit(string $mobile)
  {
    if ($response = $this->blocked('sms-send:' . $mobile)) return $response;
    $cooldownKey = 'sms-cooldown:' . $mobile;
    if (RateLimiter::tooManyAttempts($cooldownKey, 1)) {
      return response()->json([
        'message' => 'برای ارسال مجدد کمی صبر کنید.',
        'retryAfter' => RateLimiter::availableIn($cooldownKey),
      ], 429);
    }
    RateLimiter::hit($cooldownKey, 60);
    RateLimiter::hit('sms-send:' . $mobile, 300);
    return null;
  }

  // ========== PROFILE ==========

  public function profile(Request $request)
  {
    $user = $request->user();

    return response()->json([
      'success' => true,
      'data' => [
        'id' => $user->id,
        'username' => $user->username,
        'name' => $user->name,
        'email' => $user->email,
        'mobile' => $user->mobile,
        'avatar' => $user->avatar,
        'hasPassword' => $user->has_password,
        'permissionId' => $user->permission_id,
        'permissionName' => $user->permission?->name,
        'permissionMenus' => $user->permission?->menus ?? [],
        'notificationsCount' => $user->notifications_count,
        'inboxCount' => $user->inbox_count,
        'lastLogin' => $user->last_login,
        'createdAt' => $user->created_at,
      ],
    ]);
  }

  public function updateProfile(Request $request)
  {
    $user = $request->user();

    $request->validate([
      'name' => 'sometimes|string|max:255',
      'email' => 'sometimes|email|unique:users,email,' . $user->id,
      'username' => 'sometimes|string|unique:users,username,' . $user->id,
    ]);

    if ($request->has('name')) $user->name = $request->name;
    if ($request->has('email')) $user->email = $request->email;
    if ($request->has('username')) $user->username = $request->username;
    $user->save();

    return response()->json([
      'success' => true,
      'message' => 'پروفایل با موفقیت به‌روزرسانی شد',
    ]);
  }

  public function changePassword(Request $request)
  {
    $request->validate([
      'currentPassword' => 'required|string',
      'newPassword' => 'required|string|min:6',
    ]);

    $user = $request->user();

    if (!Hash::check($request->currentPassword, $user->password)) {
      return response()->json([
        'success' => false,
        'message' => 'رمز عبور فعلی اشتباه است',
      ], 400);
    }

    $user->password = bcrypt($request->newPassword);
    $user->has_password = true;
    $user->save();

    return response()->json([
      'success' => true,
      'message' => 'رمز عبور با موفقیت تغییر یافت',
    ]);
  }

  // ========== AUTH ==========

  // POST /api/login/check-mobile
  public function checkMobile(Request $request)
  {
    $request->validate(['mobile' => 'required|string']);

    $login = strtolower(trim($request->mobile));

    $user = User::where('mobile', $login)
      ->orWhere('username', $login)
      ->first();

    if (!$user && $login === 'admin') {
      $user = User::where('mobile', '09123456789')->first();
    }

    if (!$user) {
      return response()->json([
        'ok' => false,
        'message' => 'کاربری یافت نشد'
      ], 404);
    }

    return response()->json([
      'ok' => true,
      'hasPassword' => $user->has_password,
    ]);
  }

  // POST /api/login/verify
  public function verify(Request $request)
  {
    $request->validate([
      'mobile' => 'required|string',
      'credential' => 'required|string',
      'rememberMe' => 'nullable|boolean',
    ]);

    $login = strtolower(trim($request->mobile));
    $credential = $request->credential;
    $rememberMe = $request->rememberMe ?? false;

    $user = User::where('mobile', $login)
      ->orWhere('username', $login)
      ->first();

    if (!$user && $login === 'admin') {
      $user = User::where('mobile', '09123456789')->first();
    }

    if (!$user) {
      return response()->json(['message' => 'کاربر یافت نشد'], 404);
    }

    $loginLimitKey = 'password-login:' . $user->mobile;
    if ($response = $this->blocked($loginLimitKey)) return $response;

    if (!Hash::check($credential, $user->password)) {
      RateLimiter::hit($loginLimitKey, 300);
      if (RateLimiter::tooManyAttempts($loginLimitKey, 3)) {
        return $this->blocked($loginLimitKey);
      }
      return response()->json(['message' => 'رمز عبور اشتباه است'], 401);
    }

    RateLimiter::clear($loginLimitKey);

    $maxAge = $rememberMe ? 30 * 24 * 60 : 7 * 24 * 60;
    $token = $user->createToken('auth-token', ['*'], now()->addMinutes($maxAge))->plainTextToken;

    $user->last_login = now();
    $user->save();

    return response()->json([
      'success' => true,
      'user' => [
        'id' => $user->id,
        'username' => $user->username,
        'name' => $user->name,
        'mobile' => $user->mobile,
        'permissionId' => $user->permission_id,
        'permissionName' => $user->permission?->name,
        'permissionMenus' => $user->permission?->menus ?? [],
      ],
      'token' => $token,
    ]);
  }

  // POST /api/login/send-otp
  public function sendOtp(Request $request)
  {
    $request->validate([
      'mobile' => 'required|string|regex:/^09[0-9]{9}$/'
    ]);

    $user = User::where('mobile', $request->mobile)->first();

    if (!$user) {
      return response()->json([
        'ok' => false,
        'message' => 'کاربری با این شماره یافت نشد'
      ], 404);
    }

    if ($response = $this->checkSmsSendLimit($request->mobile)) return $response;

    $otp = $this->generateOtp();
    cache()->put('otp:' . $request->mobile, $otp, 300);

    $this->iranPayamak->sendPattern(
      $request->mobile,
      config('services.iranpayamak.reset_pattern_code'),
      ['code' => $otp]
    );

    return response()->json([
      'ok' => true,
      'message' => 'کد تایید به شماره شما ارسال شد',
    ]);
  }

  // POST /api/login/forgot-password
  public function forgotPassword(Request $request)
  {
    $request->validate([
      'mobile' => 'required|string|regex:/^09[0-9]{9}$/'
    ]);

    $user = User::where('mobile', $request->mobile)->first();

    if (!$user) {
      return response()->json([
        'ok' => false,
        'message' => 'کاربری با این شماره یافت نشد'
      ], 404);
    }

    if ($response = $this->checkSmsSendLimit($request->mobile)) return $response;

    $otp = $this->generateOtp();
    $expiresAt = now()->addMinutes(5)->timestamp;

    cache()->put('reset_otp:' . $request->mobile, $otp, 300);
    cache()->put('reset_otp_expires:' . $request->mobile, $expiresAt, 300);

    $this->iranPayamak->sendPattern(
      $request->mobile,
      config('services.iranpayamak.reset_pattern_code'),
      ['code' => $otp]
    );

    return response()->json([
      'ok' => true,
      'message' => 'کد تایید به شماره شما ارسال شد',
    ]);
  }

  // POST /api/login/verify-reset-otp
  public function verifyResetOtp(Request $request)
  {
    $request->validate([
      'mobile' => 'required|string|regex:/^09[0-9]{9}$/',
      'otp' => 'required|string'
    ]);

    $mobile = $request->mobile;
    $otp = $request->otp;

    $user = User::where('mobile', $mobile)->first();

    if (!$user) {
      return response()->json([
        'success' => false,
        'message' => 'کاربری یافت نشد'
      ], 404);
    }

    $storedOtp = cache()->get('reset_otp:' . $mobile);
    $expiresAt = cache()->get('reset_otp_expires:' . $mobile);
    if ($response = $this->blocked('otp-verify:' . $mobile)) return $response;

    if (!$storedOtp || !$expiresAt || now()->timestamp > $expiresAt) {
      cache()->forget('reset_otp:' . $mobile);
      cache()->forget('reset_otp_expires:' . $mobile);
      return response()->json([
        'success' => false,
        'message' => 'کد تایید منقضی شده است'
      ], 400);
    }

    if ($storedOtp !== $otp) {
      $otpLimitKey = 'otp-verify:' . $mobile;
      RateLimiter::hit($otpLimitKey, 300);
      if (RateLimiter::tooManyAttempts($otpLimitKey, 3)) {
        return $this->blocked($otpLimitKey);
      }
      return response()->json([
        'success' => false,
        'message' => 'کد تایید اشتباه است'
      ], 400);
    }

    RateLimiter::clear('otp-verify:' . $mobile);

    return response()->json([
      'success' => true,
      'message' => 'کد تایید صحیح است',
    ]);
  }

  // POST /api/login/reset-password
  public function resetPassword(Request $request)
  {
    $request->validate([
      'mobile' => 'required|string|regex:/^09[0-9]{9}$/',
      'otp' => 'required|string',
      'newPassword' => 'required|string|min:6',
    ]);

    $mobile = $request->mobile;
    $otp = $request->otp;
    $newPassword = $request->newPassword;

    $user = User::where('mobile', $mobile)->first();

    if (!$user) {
      return response()->json([
        'success' => false,
        'message' => 'کاربری یافت نشد'
      ], 404);
    }

    $storedOtp = cache()->get('reset_otp:' . $mobile);
    $expiresAt = cache()->get('reset_otp_expires:' . $mobile);
    if ($response = $this->blocked('otp-verify:' . $mobile)) return $response;

    if (!$storedOtp || !$expiresAt || now()->timestamp > $expiresAt) {
      cache()->forget('reset_otp:' . $mobile);
      cache()->forget('reset_otp_expires:' . $mobile);
      return response()->json([
        'success' => false,
        'message' => 'کد تایید منقضی شده است'
      ], 400);
    }

    if ($storedOtp !== $otp) {
      $otpLimitKey = 'otp-verify:' . $mobile;
      RateLimiter::hit($otpLimitKey, 300);
      if (RateLimiter::tooManyAttempts($otpLimitKey, 3)) {
        return $this->blocked($otpLimitKey);
      }
      return response()->json([
        'success' => false,
        'message' => 'کد تایید اشتباه است'
      ], 400);
    }

    $user->password = bcrypt($newPassword);
    $user->has_password = true;
    $user->save();

    cache()->forget('reset_otp:' . $mobile);
    cache()->forget('reset_otp_expires:' . $mobile);

    return response()->json([
      'success' => true,
      'message' => 'رمز عبور با موفقیت تغییر یافت',
    ]);
  }

  // POST /api/logout
  public function logout(Request $request)
  {
    if ($request->user()) {
      $request->user()->currentAccessToken()->delete();
    }

    return response()->json(['success' => true]);
  }

  // ========== EMPLOYEES ==========

  // GET /api/employees
  public function employees()
  {
    $users = User::with('permission')
      ->where('is_admin', false)
      ->get()
      ->map(function ($user) {
        return [
          'id' => $user->id,
          'username' => $user->username,
          'name' => $user->name,
          'mobile' => $user->mobile,
          'email' => $user->email,
          'permission_id' => $user->permission_id,
          'permission_name' => $user->permission?->name,
          'created_at' => $user->created_at,
        ];
      });

    return response()->json(['success' => true, 'data' => $users]);
  }

  // POST /api/employees
  public function storeEmployee(Request $request)
  {
    if ($request->has('email') && (is_null($request->email) || trim($request->email) === '')) {
      $request->merge(['email' => null]);
    }

    $validated = $request->validate([
      'username' => 'required|string|unique:users,username',
      'name' => 'required|string|max:255',
      'mobile' => 'required|regex:/^09\d{9}$/|unique:users,mobile',
      'email' => 'nullable|email|unique:users,email',
      'password' => 'required|min:6',
      'permission_id' => 'required|integer|exists:permissions,id',
    ]);

    $user = User::create([
      'username' => $validated['username'],
      'name' => $validated['name'],
      'mobile' => $validated['mobile'],
      'email' => $validated['email'] ?? null,
      'password' => bcrypt($validated['password']),
      'permission_id' => $validated['permission_id'],
      'has_password' => true,
      'is_admin' => false,
    ]);

    return response()->json([
      'success' => true,
      'message' => 'کارمند با موفقیت ثبت شد',
      'data' => [
        'id' => $user->id,
        'username' => $user->username,
        'name' => $user->name,
        'mobile' => $user->mobile,
        'email' => $user->email,
        'permission_id' => $user->permission_id,
        'permission_name' => $user->permission?->name,
      ],
    ], 201);
  }

  // PUT /api/employees/{id}
  public function updateEmployee(Request $request, $id)
  {
    $user = User::where('is_admin', false)->findOrFail($id);

    if ($request->has('email') && (is_null($request->email) || trim($request->email) === '')) {
      $request->merge(['email' => null]);
    }

    $validated = $request->validate([
      'username' => 'sometimes|string|unique:users,username,' . $id,
      'name' => 'sometimes|string|max:255',
      'mobile' => 'sometimes|regex:/^09\d{9}$/|unique:users,mobile,' . $id,
      'email' => 'nullable|email|unique:users,email,' . $id,
      'permission_id' => 'sometimes|integer|exists:permissions,id',
      'password' => 'nullable|min:6',
    ]);

    if ($request->has('username')) $user->username = $validated['username'];
    if ($request->has('name')) $user->name = $validated['name'];
    if ($request->has('mobile')) $user->mobile = $validated['mobile'];
    if ($request->has('email')) $user->email = $validated['email'] ?? $user->email;
    if ($request->has('permission_id')) $user->permission_id = $validated['permission_id'];
    if ($request->filled('password')) {
      $user->password = bcrypt($validated['password']);
    }
    $user->save();

    return response()->json([
      'success' => true,
      'message' => 'کارمند به‌روزرسانی شد',
    ]);
  }

  // DELETE /api/employees/{id}
  public function deleteEmployee($id)
  {
    $user = User::where('is_admin', false)->findOrFail($id);
    $user->delete();

    return response()->json(['success' => true, 'message' => 'کارمند حذف شد']);
  }
}
