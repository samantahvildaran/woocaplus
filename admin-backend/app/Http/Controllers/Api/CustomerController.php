<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Package;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Str;

class CustomerController extends Controller
{
  // GET /api/customers
  public function index(Request $request)
  {
    $pageSize = min(max((int) $request->get('pageSize', 15), 1), 15);
    $page = max((int) $request->get('page', 1), 1);
    $maxPages = 3;

    $query = Customer::query()->select([
      'id',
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
      'package_name',
      'package_price',
      'purchase_date',
      'activation_date',
      'payment_status',
      'system_status',
      'avatar_urls',
      'link'
    ]);

    if ($request->filled('package') && $request->package !== 'همه') {
      $query->where('package_name', $request->package);
    }

    if ($request->filled('payment') && $request->payment !== 'همه') {
      $query->where('payment_status', $request->payment);
    }

    if ($request->filled('system') && $request->system !== 'همه') {
      $query->where('system_status', $request->system);
    }

    $hasSearch = $request->filled('q');
    $search = trim((string) $request->get('q', ''));

    if ($hasSearch && $search !== '') {
      $normalizedSearch = $this->normalizeSearchValue($search);
      $digitSearch = $this->toEnglishDigits($normalizedSearch);

      $query->where(function ($q) use ($normalizedSearch, $digitSearch) {
        $q->where('name', 'like', $normalizedSearch . '%')
          ->orWhere('mobile', 'like', $digitSearch . '%')
          ->orWhere('email', 'like', $normalizedSearch . '%')
          ->orWhere('slug', 'like', $normalizedSearch . '%')
          ->orWhere('company_name', 'like', '%' . $normalizedSearch . '%')
          ->orWhere('province', 'like', '%' . $normalizedSearch . '%')
          ->orWhere('city', 'like', '%' . $normalizedSearch . '%')
          ->orWhere('website_url', 'like', '%' . $normalizedSearch . '%');
      });
    }

    $sortMap = [
      'name' => 'name',
      'personType' => 'person_type',
      'package' => 'package_name',
      'packagePrice' => 'package_price',
      'purchaseDate' => 'purchase_date',
      'activationDate' => 'activation_date',
      'paymentStatus' => 'payment_status',
      'systemStatus' => 'system_status',
      'websiteUrl' => 'website_url',
    ];

    $sortKey = (string) $request->get('sortKey', 'purchaseDate');
    $sortColumn = $sortMap[$sortKey] ?? 'purchase_date';

    $sortDir = strtolower((string) $request->get('sortDir', 'desc'));
    $sortDir = in_array($sortDir, ['asc', 'desc'], true) ? $sortDir : 'desc';

    $query->orderBy($sortColumn, $sortDir)->orderBy('id', 'desc');

    // در حالت بدون جستجو فقط 45 رکورد آخر (3 صفحه) قابل دسترسی
    if (!$hasSearch) {
      $page = min($page, $maxPages);
    }

    $total = (clone $query)->count();

    if (!$hasSearch) {
      $limitedTotal = min($total, $pageSize * $maxPages);
      $totalPages = max((int) ceil($limitedTotal / $pageSize), 1);
      $page = min($page, $totalPages);

      $customers = $query
        ->skip(($page - 1) * $pageSize)
        ->take($pageSize)
        ->get();
    } else {
      $totalPages = max((int) ceil($total / $pageSize), 1);
      $page = min($page, $totalPages);

      $customers = $query
        ->skip(($page - 1) * $pageSize)
        ->take($pageSize)
        ->get();
    }

    $data = $customers->map(function ($customer) {
      return [
        'id' => $customer->id,
        'name' => $customer->name,
        'slug' => $customer->slug,
        'email' => $customer->email,
        'mobile' => $customer->mobile,
        'personType' => $customer->person_type ?? 'حقیقی',
        'companyName' => $customer->company_name ?? '',
        'postalCode' => $customer->postal_code ?? '',
        'province' => $customer->province ?? '',
        'city' => $customer->city ?? '',
        'address' => $customer->address ?? '',
        'websiteUrl' => $customer->website_url ?? '',
        'gender' => $customer->gender ?? '',
        'birthDate' => $customer->birth_date,
        'package' => $customer->package_name ?? '',
        'packagePrice' => (int) ($customer->package_price ?? 0),
        'purchaseDate' => $customer->purchase_date,
        'activationDate' => $customer->activation_date,
        'paymentStatus' => $customer->payment_status ?? 'در انتظار',
        'systemStatus' => $customer->system_status ?? 'غیرفعال',
        'avatar_urls' => $customer->avatar_urls,
        'link' => $customer->link ?: "/customers/{$customer->id}",
      ];
    });

    return response()->json([
      'success' => true,
      'data' => $data,
      'total' => $hasSearch ? $total : min($total, $pageSize * $maxPages),
      'page' => $page,
      'pageSize' => $pageSize,
      'totalPages' => $hasSearch ? $totalPages : min($totalPages, $maxPages),
      'maxPages' => $maxPages,
      'hasMore' => $hasSearch ? ($page < $totalPages) : ($page < min($totalPages, $maxPages)),
    ]);
  }

  // POST /api/customers
  public function store(Request $request)
  {
    $request->validate([
      'fullName' => 'required|string|max:255',
      'mobile' => 'required|regex:/^09\d{9}$/|unique:customers,mobile',
      'email' => 'nullable|email|unique:customers,email',
      'personType' => 'required|string|max:50',
      'companyName' => 'nullable|string|max:255',
      'postalCode' => 'nullable|string|size:10',
      'province' => 'required|string|max:100',
      'city' => 'required|string|max:100',
      'address' => 'nullable|string',
      'websiteUrl' => 'required|string|max:255',
      'package' => 'required|string|max:255',
      'purchaseDate' => 'required|date',
      'activationDate' => 'required|date',
      'paymentStatus' => 'required|string|max:50',
      'systemStatus' => 'required|string|max:50',
      'gender' => 'nullable|string|max:20',
      'birthDate' => 'nullable|date',
    ]);

    $baseSlug = Str::slug($request->fullName, '-');
    if (!$baseSlug) {
      $baseSlug = 'customer';
    }

    $slug = $baseSlug;
    $counter = 1;
    while (Customer::where('slug', $slug)->exists()) {
      $slug = $baseSlug . '-' . $counter++;
    }

    $package = Package::where('name', $request->package)->first();
    if (!$package) {
      return response()->json([
        'success' => false,
        'error' => "پکیج {$request->package} یافت نشد"
      ], 404);
    }

    $cleanWebsiteUrl = $request->websiteUrl
      ? preg_replace('/^https?:\/\//i', '', trim($request->websiteUrl))
      : '';

    $customer = Customer::create([
      'name' => $request->fullName,
      'slug' => $slug,
      'email' => $request->email,
      'mobile' => $this->toEnglishDigits($request->mobile),
      'person_type' => $request->personType,
      'company_name' => $request->companyName,
      'postal_code' => $request->postalCode,
      'province' => $request->province,
      'city' => $request->city,
      'address' => $request->address,
      'website_url' => $cleanWebsiteUrl,
      'gender' => $request->gender,
      'birth_date' => $request->birthDate,
      'package_id' => $package->id,
      'package_name' => $package->name,
      'package_price' => $package->price,
      'purchase_date' => $request->purchaseDate,
      'activation_date' => $request->activationDate,
      'payment_status' => $request->paymentStatus,
      'system_status' => $request->systemStatus,
      'avatar_urls' => [
        '48' => "https://api.dicebear.com/7.x/initials/svg?seed=" . urlencode($request->fullName)
      ],
      'link' => '/customers/temp',
    ]);

    $customer->link = "/customers/{$customer->id}";
    $customer->save();

    $package->increment('customers_count');
    $package->increment('total_revenue', $package->price);

    return response()->json([
      'success' => true,
      'message' => 'مشتری با موفقیت ثبت شد',
      'data' => [
        'id' => $customer->id,
        'slug' => $customer->slug,
        'name' => $customer->name,
        'email' => $customer->email
      ],
    ], 201);
  }

  // GET /api/customers/{id}
  public function show($id)
  {
    $customer = Customer::findOrFail($id);

    return response()->json([
      'success' => true,
      'data' => [
        'id' => $customer->id,
        'name' => $customer->name,
        'slug' => $customer->slug,
        'email' => $customer->email,
        'mobile' => $customer->mobile,
        'personType' => $customer->person_type ?? 'حقیقی',
        'companyName' => $customer->company_name ?? '',
        'postalCode' => $customer->postal_code ?? '',
        'province' => $customer->province ?? '',
        'city' => $customer->city ?? '',
        'address' => $customer->address ?? '',
        'websiteUrl' => $customer->website_url ?? '',
        'gender' => $customer->gender ?? '',
        'birthDate' => $customer->birth_date,
        'package' => $customer->package_name ?? '',
        'packagePrice' => (int) ($customer->package_price ?? 0),
        'purchaseDate' => $customer->purchase_date,
        'activationDate' => $customer->activation_date,
        'paymentStatus' => $customer->payment_status ?? 'در انتظار',
        'systemStatus' => $customer->system_status ?? 'غیرفعال',
        'avatar_urls' => $customer->avatar_urls,
        'link' => $customer->link ?: "/customers/{$customer->id}",
        'createdAt' => $customer->created_at,
        'updatedAt' => $customer->updated_at,
      ],
    ]);
  }

  // PUT /api/customers/{id}
  public function update(Request $request, $id)
  {
    $customer = Customer::findOrFail($id);

    $request->validate([
      'email' => ['sometimes', 'nullable', 'email', Rule::unique('customers', 'email')->ignore($customer->id)],
      'mobile' => ['sometimes', 'nullable', 'regex:/^09\d{9}$/', Rule::unique('customers', 'mobile')->ignore($customer->id)],
    ]);

    $updateData = [];

    if ($request->has('fullName')) $updateData['name'] = $request->fullName;
    if ($request->has('email')) $updateData['email'] = $request->email;
    if ($request->has('mobile')) $updateData['mobile'] = $this->toEnglishDigits($request->mobile);
    if ($request->has('personType')) $updateData['person_type'] = $request->personType;
    if ($request->has('companyName')) $updateData['company_name'] = $request->companyName;
    if ($request->has('postalCode')) $updateData['postal_code'] = $request->postalCode;
    if ($request->has('province')) $updateData['province'] = $request->province;
    if ($request->has('city')) $updateData['city'] = $request->city;
    if ($request->has('address')) $updateData['address'] = $request->address;
    if ($request->has('websiteUrl')) {
      $updateData['website_url'] = $request->websiteUrl
        ? preg_replace('/^https?:\/\//i', '', trim($request->websiteUrl))
        : '';
    }
    if ($request->has('gender')) $updateData['gender'] = $request->gender;
    if ($request->has('birthDate')) $updateData['birth_date'] = $request->birthDate;
    if ($request->has('purchaseDate')) $updateData['purchase_date'] = $request->purchaseDate;
    if ($request->has('activationDate')) $updateData['activation_date'] = $request->activationDate;
    if ($request->has('paymentStatus')) $updateData['payment_status'] = $request->paymentStatus;
    if ($request->has('systemStatus')) $updateData['system_status'] = $request->systemStatus;

    if ($request->has('package') && $request->package !== $customer->package_name) {
      if ($customer->package_id) {
        Package::where('id', $customer->package_id)->decrement('customers_count');
        Package::where('id', $customer->package_id)->decrement('total_revenue', $customer->package_price);
      }

      $newPackage = Package::where('name', $request->package)->first();
      if ($newPackage) {
        $updateData['package_id'] = $newPackage->id;
        $updateData['package_name'] = $newPackage->name;
        $updateData['package_price'] = $newPackage->price;
        $newPackage->increment('customers_count');
        $newPackage->increment('total_revenue', $newPackage->price);
      }
    }

    $customer->update($updateData);

    return response()->json([
      'success' => true,
      'message' => 'اطلاعات مشتری با موفقیت به‌روزرسانی شد',
      'data' => [
        'id' => $customer->id,
        'name' => $customer->name,
        'email' => $customer->email
      ],
    ]);
  }

  // DELETE /api/customers/{id}
  public function destroy($id)
  {
    $customer = Customer::findOrFail($id);

    if ($customer->package_id) {
      Package::where('id', $customer->package_id)->decrement('customers_count');
      Package::where('id', $customer->package_id)->decrement('total_revenue', $customer->package_price);
    }

    $customer->delete();

    return response()->json([
      'success' => true,
      'message' => 'مشتری با موفقیت حذف شد'
    ]);
  }

  private function toEnglishDigits(?string $value): string
  {
    $value = (string) $value;

    $persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    $arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    $english = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    $value = str_replace($persian, $english, $value);
    $value = str_replace($arabic, $english, $value);

    return $value;
  }

  private function normalizeSearchValue(?string $value): string
  {
    $value = trim((string) $value);
    return $this->toEnglishDigits($value);
  }
}