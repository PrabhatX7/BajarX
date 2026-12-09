export interface User {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
  avatar?: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  category: Category | null;
  createdAt: string;
}

export interface ProductList {
  products: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CartItem {
  id: number;
  quantity: number;
  product: Product;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}
export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "failed";

export interface OrderItem {
  id: number;
  productName: string;
  price: number;
  quantity: number;
  product?: Product | null;
}

export interface Order {
  id: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  shippingAddress: string;
  phone: string;
  createdAt: string;
  items: OrderItem[];
}

export interface OrderUser {
  id: number;
  name: string;
  email: string;
}

export interface AdminOrderSummary {
  id: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  createdAt: string;
  user: OrderUser | null;
  itemCount: number;
}

export interface AdminOrderList {
  orders: AdminOrderSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminOrder extends Order {
  user: OrderUser | null;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}
