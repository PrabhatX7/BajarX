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