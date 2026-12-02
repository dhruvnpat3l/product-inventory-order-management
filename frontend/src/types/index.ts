export type UserRole = 'ADMIN' | 'CUSTOMER';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role: UserRole;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  password: string;
  password2: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Category {
  id: number;
  name: string;
  description: string;
  product_count: number;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  category: number;
  category_name: string;
  price: string;
  stock: number;
  low_stock_threshold: number;
  image: string | null;
  is_active: boolean;
  is_low_stock: boolean;
  is_out_of_stock: boolean;
  created_at: string;
  updated_at: string;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id: number;
  product: number | null;
  product_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

export interface Order {
  id: number;
  customer: number;
  customer_username: string;
  customer_email: string;
  status: OrderStatus;
  total_price: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface AdminDashboard {
  total_products: number;
  low_stock_count: number;
  out_of_stock_count: number;
  low_stock_products: Product[];
  total_orders: number;
  revenue: string;
}

export interface CustomerDashboard {
  total_orders: number;
  recent_orders: Order[];
}
