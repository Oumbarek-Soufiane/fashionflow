import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { Product } from '../models';

function product(id: string, price: number): Product {
  return { id, name: `Product ${id}`, price, sizes: ['S', 'M', 'L'], imageUrls: [], stockQuantity: 10 } as unknown as Product;
}

describe('CartService', () => {
  const dress = product('dress', 349.9);
  const jacket = product('jacket', 499);
  let cart: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    cart = TestBed.inject(CartService);
  });

  afterEach(() => localStorage.clear());

  it('starts empty', () => {
    expect(cart.items()).toEqual([]);
    expect(cart.totalItems()).toBe(0);
    expect(cart.subtotal()).toBe(0);
  });

  it('adds a product in the chosen size', () => {
    cart.addItem(dress, 'M');
    expect(cart.items()).toEqual([{ product: dress, selectedSize: 'M', quantity: 1 }]);
    expect(cart.isInCart('dress')).toBeTrue();
    expect(cart.isInCart('jacket')).toBeFalse();
  });

  it('adding the same product and size again increases the quantity', () => {
    cart.addItem(dress, 'M');
    cart.addItem(dress, 'M', 2);
    expect(cart.items().length).toBe(1);
    expect(cart.items()[0].quantity).toBe(3);
  });

  it('keeps different sizes of the same product as separate lines', () => {
    cart.addItem(dress, 'S');
    cart.addItem(dress, 'L');
    expect(cart.items().map(i => i.selectedSize)).toEqual(['S', 'L']);
  });

  it('computes item count and subtotal', () => {
    cart.addItem(dress, 'M', 2);
    cart.addItem(jacket, 'L');
    expect(cart.totalItems()).toBe(3);
    expect(cart.subtotal()).toBeCloseTo(1198.8, 2);
    expect(cart.cart()).toEqual({ items: cart.items(), totalItems: 3, subtotal: cart.subtotal() });
  });

  it('updates a quantity, and removes the line when it drops to 0', () => {
    cart.addItem(dress, 'M');
    cart.updateQuantity('dress', 'M', 4);
    expect(cart.items()[0].quantity).toBe(4);

    cart.updateQuantity('dress', 'M', 0);
    expect(cart.items()).toEqual([]);
  });

  it('removes only the matching product and size', () => {
    cart.addItem(dress, 'S');
    cart.addItem(dress, 'M');
    cart.removeItem('dress', 'S');
    expect(cart.items().map(i => i.selectedSize)).toEqual(['M']);
  });

  it('clears the basket', () => {
    cart.addItem(dress, 'M');
    cart.addItem(jacket, 'L');
    cart.clear();
    expect(cart.totalItems()).toBe(0);
  });

  it('saves the basket to localStorage so it survives a page reload', () => {
    cart.addItem(jacket, 'L', 2);
    TestBed.flushEffects();
    const saved = JSON.parse(localStorage.getItem('cart')!);
    expect(saved[0].product.id).toBe('jacket');
    expect(saved[0].quantity).toBe(2);
  });

  it('restores a saved basket on start-up', () => {
    localStorage.setItem('cart', JSON.stringify([{ product: dress, selectedSize: 'S', quantity: 2 }]));
    TestBed.resetTestingModule();
    const restored = TestBed.inject(CartService);
    expect(restored.totalItems()).toBe(2);
  });

  it('ignores a corrupted saved basket instead of crashing', () => {
    localStorage.setItem('cart', '{not json');
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).items()).toEqual([]);
  });
});
