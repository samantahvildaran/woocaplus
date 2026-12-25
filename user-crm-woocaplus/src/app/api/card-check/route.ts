import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nationalCode, birthDate, cardNumber } = body;

    if (!nationalCode || !birthDate || !cardNumber) {
      return NextResponse.json({ success: false, message: "اطلاعات ناقص است" }, { status: 400 });
    }

    const token = process.env.CARD_CHECK_API;
    if (!token) {
      return NextResponse.json({ success: false, message: "سرویس احراز هویت پیکربندی نشده" }, { status: 500 });
    }

    // JalaliDatePicker outputs "1370-01-01", API expects "1370/1/1"
    const normalizedDate = birthDate.replace(/-/g, "/").replace(/\/0(\d)/g, "/$1");

    const res = await fetch("https://s.api.ir/api/sw1/CardMatch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
      },
      body: JSON.stringify({ nationalCode, birthDate: normalizedDate, cardNumber }),
    });

    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ success: false, message: "خطا در ارتباط با سرویس احراز هویت" }, { status: 500 });
  }
}
