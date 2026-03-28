import { Injectable, signal, computed, effect } from '@angular/core';
import { Cart, CartItem, Product, Size } from '../models';

@Injectable({ providedIn: 'root' })
export class CartService {
  // ── State ─────────────────────────────────────────────────
  readonly items = signal<CartItem[]>(this.loadFromStorage());

  readonly totalItems = computed(() =>
    this.items().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly subtotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  readonly cart = computed<Cart>(() => ({
    items: this.items(),
    totalItems: this.totalItems(),
    subtotal: this.subtotal(),
  }));

  // Persist to localStorage on every change
  constructor() {
    effect(() => {
      localStorage.setItem('cart', JSON.stringify(this.items()));
    });
  }

  // ── Actions ───────────────────────────────────────────────
  addItem(product: Product, size: Size, quantity = 1) {
    this.items.update(items => {
      const existing = items.find(
        i => i.product.id === product.id && i.selectedSize === size
      );
      if (existing) {
        return items.map(i =>
          i.product.id === product.id && i.selectedSize === size
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...items, { product, selectedSize: size, quantity }];
    });
  }

  removeItem(productId: string, size: Size) {
    this.items.update(items =>
      items.filter(i => !(i.product.id === productId && i.selectedSize === size))
    );
  }

  updateQuantity(productId: string, size: Size, quantity: number) {
    if (quantity <= 0) {
      this.removeItem(productId, size);
      return;
    }
    this.items.update(items =>
      items.map(i =>
        i.product.id === productId && i.selectedSize === size
          ? { ...i, quantity }
          : i
      )
    );
  }

  clear() {
    this.items.set([]);
  }

  isInCart(productId: string): boolean {
    return this.items().some(i => i.product.id === productId);
  }

  // ── Storage ───────────────────────────────────────────────
  private loadFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem('cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}
