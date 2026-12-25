export interface SiteInfo {
  site_name: string;
  site_url: string;
  wp_version: string;
  plugin_version: string;
  total_customers: number;
  total_orders: number;
  total_products: number;
}

export interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  total_spent: string;
  order_count: number;
  last_order: string | null;
  date_created: string;
}

export interface Order {
  id: number;
  status: string;
  total: string;
  currency: string;
  customer_name: string;
  customer_email: string;
  date: string;
}

export interface Stats {
  total_customers: number;
  total_orders: number;
  total_products: number;
  total_revenue: number;
  orders_today: number;
  orders_this_month: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page: number;
    per_page: number;
    total: number;
  };
}
