import { auth } from "./auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

interface RegisterData {
  fullName?: string;
  firstName?: string;
  familyName?: string;
  mobile: string;
  password: string;
  email?: string;
  otp: string;
  planSlug: string;
  billingCycle: "monthly" | "yearly";

  personType?: "real" | "legal";
  businessName?: string;
  businessType?: string;
  businessActivity?: string;
  username?: string;
  companyName?: string;
  companyNationalId?: string;
  registrationNumber?: string;
  companyPhone?: string;
}

interface LoginData {
  username?: string;
  mobile?: string;
  password: string;
  rememberMe?: boolean;
}

interface CheckAvailabilityData {
  mobile?: string;
  email?: string;
}

async function safeFetch(input: RequestInfo | URL, init?: RequestInit) {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error(
      "ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.",
    );
  }
}

async function parseError(
  response: Response,
  fallback: string,
): Promise<never> {
  let payload: any = null;

  try {
    payload = await response.json();
  } catch {
    throw new Error(fallback);
  }

  const message = payload?.message;

  if (Array.isArray(message) && message.length > 0) {
    throw new Error(String(message[0]));
  }

  if (typeof message === "string" && message.trim()) {
    throw new Error(message);
  }

  if (typeof payload?.error === "string" && payload.error.trim()) {
    throw new Error(payload.error);
  }

  throw new Error(fallback);
}

// ✅ route صحیح مطابق کنترلر فعلی بک‌اند: GET /auth/check
export async function checkRegisterAvailability(data: CheckAvailabilityData) {
  const params = new URLSearchParams();
  if (data.mobile) params.append("mobile", data.mobile);
  if (data.email) params.append("email", data.email);

  const response = await safeFetch(
    `${API_BASE_URL}/auth/check?${params.toString()}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    await parseError(response, "خطا در بررسی ایمیل/موبایل");
  }

  return response.json(); // { exists: boolean }
}

export async function registerUser(data: RegisterData) {
  const response = await safeFetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    await parseError(response, "خطا در ثبت نام");
  }

  const result = await response.json();

  if (result?.accessToken) {
    auth.setTokens(result.accessToken, result.refreshToken);
    auth.setUser(result.user);
  }

  return result;
}
export async function loginUser(data: LoginData) {
  const response = await safeFetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    await parseError(response, "خطا در ورود");
  }

  const result = await response.json();

  if (result?.accessToken) {
    auth.setTokens(result.accessToken, result.refreshToken, !!data.rememberMe);
    auth.setUser(result.user);
  }

  return result;
}

export async function forgotPassword(mobile: string) {
  const response = await safeFetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile }),
  });

  if (!response.ok) {
    await parseError(response, "کاربری با این شماره یافت نشد");
  }

  return response.json();
}

export async function sendOtp(mobile: string, purpose: string = "register") {
  const response = await safeFetch(`${API_BASE_URL}/auth/send-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile, purpose }),
  });

  if (!response.ok) {
    await parseError(response, "خطا در ارسال کد");
  }

  return response.json();
}

export async function verifyOtp(
  mobile: string,
  otp: string,
  purpose: string = "register",
) {
  const response = await safeFetch(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile, otp, purpose }),
  });

  if (!response.ok) {
    await parseError(response, "کد تایید اشتباه است");
  }

  return response.json();
}

export async function logoutUser() {
  const token = auth.getAccessToken();

  if (!token) {
    auth.logout();
    return;
  }

  try {
    await safeFetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } finally {
    auth.logout();
  }
}

export async function getProfile() {
  const token = auth.getAccessToken();

  if (!token) throw new Error("لطفا وارد شوید");

  const response = await safeFetch(`${API_BASE_URL}/auth/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) {
      auth.logout();
      throw new Error("لطفا دوباره وارد شوید");
    }
    await parseError(response, "خطا در دریافت اطلاعات کاربر");
  }

  const data = await response.json();
  return data?.user || data;
}

export async function resetPassword(
  mobile: string,
  otp: string,
  newPassword: string,
) {
  const response = await safeFetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile, otp, newPassword }),
  });

  if (!response.ok) {
    await parseError(response, "خطا در تغییر رمز");
  }

  return response.json();
}

export async function generatePluginToken(siteUrl: string, siteName?: string) {
  const token = auth.getAccessToken();
  if (!token) throw new Error("لطفا وارد شوید");

  const response = await safeFetch(`${API_BASE_URL}/plugin/generate-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ siteUrl, siteName }),
  });

  if (!response.ok) {
    await parseError(response, "خطا در ساخت توکن");
  }

  return response.json();
}

export async function deactivatePluginToken() {
  const token = auth.getAccessToken();
  if (!token) throw new Error("لطفا وارد شوید");

  const response = await safeFetch(`${API_BASE_URL}/plugin/deactivate-token`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    await parseError(response, "خطا در غیرفعال کردن توکن");
  }

  return response.json();
}
