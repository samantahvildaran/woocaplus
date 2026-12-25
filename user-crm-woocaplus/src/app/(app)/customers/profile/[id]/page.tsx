"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { SkeletonPage } from "@/components/ui/Skeleton";
import CustomerProfileClient from "./CustomerProfileClient";
import { auth } from "@/lib/auth";

export default function CustomerProfilePage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadCustomerData();
  }, [id]);

  const loadCustomerData = async () => {
    try {
      const token = auth.getAccessToken();
      if (!token) {
        setLoading(false);
        return;
      }

      // گرفتن مشتری از دیتابیس پنل
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/customers?page=1&limit=500`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (!res.ok) {
        setLoading(false);
        return;
      }

      const result = await res.json();
      const customers = result.data || [];

      // پیدا کردن مشتری
      const customer = customers.find(
        (c: any) => c.id === id || String(c.wpCustomerId) === id,
      );

      if (customer) {
        // گرفتن سفارشات این مشتری از دیتابیس پنل
        const ordersRes = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/orders?page=1&limit=200`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        let customerOrders: any[] = [];
        let purchasedProducts: any[] = [];

        if (ordersRes.ok) {
          const ordersResult = await ordersRes.json();
          const allOrders = ordersResult.data || [];

          // فیلتر سفارشات این مشتری
          customerOrders = allOrders.filter(
            (o: any) =>
              o.customerId === customer.id ||
              String(o.wpCustomerId) === String(customer.wpCustomerId),
          );

          // استخراج محصولات خریداری شده
          const productMap = new Map<string, any>();
          customerOrders.forEach((order: any) => {
            if (order.items && Array.isArray(order.items)) {
              order.items.forEach((item: any) => {
                const key = item.productId || item.productName;
                if (productMap.has(key)) {
                  const existing = productMap.get(key);
                  existing.quantity += item.quantity || 1;
                  existing.total += parseFloat(item.total || "0");
                } else {
                  productMap.set(key, {
                    productId: item.productId || null,
                    productName: item.productName || "محصول",
                    quantity: item.quantity || 1,
                    total: parseFloat(item.total || "0"),
                    orderDate: order.dateCreated,
                  });
                }
              });
            }
          });
          purchasedProducts = Array.from(productMap.values());
        }

        const totalSpent = customerOrders.reduce(
          (sum, o) => sum + parseFloat(o.total || "0"),
          0,
        );

        setData({
          id: customer.id,
          wpCustomerId: customer.wpCustomerId || customer.id,
          fullName:
            `${customer.firstName || ""} ${customer.lastName || ""}`.trim() ||
            "بدون نام",
          firstName: customer.firstName || "",
          lastName: customer.lastName || "",
          mobile: customer.phone || customer.mobile || "—",
          email: customer.email || "—",
          totalSpent: totalSpent || parseFloat(customer.totalSpent || "0"),
          orderCount: customerOrders.length || customer.orderCount || 0,
          // These values are synchronized from the WordPress loyalty ledger.
          // `loyaltyPoints` is an obsolete compatibility field and is not the
          // customer's lifetime or redeemable balance.
          totalPoints: Number(customer.totalPoints ?? 0),
          usablePoints: Number(customer.usablePoints ?? 0),
          level: customer.loyaltyTier || "برنز",
          customerCode: customer.memberCode || `WCP-${String(customer.wpCustomerId || customer.id).padStart(6, "0")}`,
          createdAt: customer.createdAt || new Date().toISOString(),
          lastPurchaseAt: customer.lastOrderAt || null,
          lastPurchaseDate: customer.lastOrderAt || null,
          address: customer.address || customer.homeAddress || "",
          province: customer.province || "",
          city: customer.city || "",
          postalCode: customer.postalCode || "",
          isActive: customer.isActive !== undefined ? customer.isActive : true,
          walletBalance: customer.walletBalance || 0,
          totalDeposits: 0,
          totalWithdrawals: 0,
          // سفارشات واقعی
          orders: customerOrders.map((o: any) => ({
            id: o.id,
            wpOrderId: o.wpOrderId || o.id,
            orderNumber: o.orderNumber || String(o.wpOrderId),
            status: o.status,
            total: parseFloat(o.total || "0"),
            currency: o.currency || "IRT",
            paymentMethod: o.paymentMethod || "",
            dateCreated: o.dateCreated || o.createdAt,
            dateCompleted: o.dateCompleted || null,
            items: o.items || [],
          })),
          // محصولات خریداری شده
          purchasedProducts,
          vouchers: [],
          friends: [],
          messages: [],
          notes: [],
        });
      }
    } catch (error) {
      console.error("خطا در لود اطلاعات مشتری:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <main dir="rtl" className="min-h-screen bg-bg-page p-4 sm:p-6">
        <SkeletonPage />
      </main>
    );
  }

  if (!data) {
    return (
      <main dir="rtl" className="min-h-screen bg-bg-page p-4 sm:p-6">
        <div className="py-20 text-center text-text-muted">مشتری یافت نشد</div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-bg-page p-4 sm:p-6">
      <CustomerProfileClient data={data} />
    </main>
  );
}
