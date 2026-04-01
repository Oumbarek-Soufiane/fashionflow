// ─── Product ──────────────────────────────────────────────
export interface Category {
  id: string;        // The UUID from Postgres
  name: string;      // e.g., 'Jeans', 'Summer 2026'
  description?: string;
  imageUrl?: string; // Add this line
}

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface Product {
  id: string;
  name: string;
  description: string;
  category: Category; // Changed from Category string type to the Category Interface
  price: number;
  originalPrice?: number;
  sizes: Size[];
  imageUrls: string[];
  stockQuantity: number;
  averageRating: number;
  reviewCount: number;
  viewCount: number;
  isNew?: boolean;
  isSale?: boolean;
  createdAt: string;
}

export interface ProductFilterRequest {
  categories?: string[]; // These will now be the category UUID strings
  minPrice?: number;
  maxPrice?: number;
  sizes?: Size[];
  sortBy?: 'price_asc' | 'price_desc' | 'newest' | 'rating' | 'popular';
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// ─── Cart ─────────────────────────────────────────────────
export interface CartItem {
  product: Product;
  selectedSize: Size;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
}

// ─── User / Auth ──────────────────────────────────────────
export type UserRole = 'ADMIN' | 'USER' | 'GUEST';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ─── Order ────────────────────────────────────────────────
export type OrderStatus =
  | 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  product: Product;
  selectedSize: Size;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: ShippingAddress;
  stripePaymentIntentId: string;
  createdAt: string;
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface CheckoutRequest {
  items: { productId: string; size: Size; quantity: number }[];
  shippingAddress: ShippingAddress;
}

// ─── Payment ──────────────────────────────────────────────
export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
}

// ─── Recommendations ──────────────────────────────────────
export interface RecommendationResponse {
  userId?: string;
  products: Product[];
  type: 'PERSONALIZED' | 'TRENDING' | 'SIMILAR';
}
