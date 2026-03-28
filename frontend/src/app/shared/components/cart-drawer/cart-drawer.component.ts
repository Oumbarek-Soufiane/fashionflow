import {
  Component, Input, Output, EventEmitter, inject,
  OnChanges, SimpleChanges, ElementRef, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core'; // <-- 1. IMPORT TRANSLATE MODULE
import { CartService } from '../../../core/services/cart.service';
import { CartItem, Size } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div
      class="overlay"
      [class.open]="isOpen"
      (click)="closed.emit()"
    ></div>

    <aside #drawer class="cart-drawer" [class.open]="isOpen" role="dialog" aria-label="Shopping cart">
      
      <div class="drawer-header">
        <h2 class="drawer-title">{{ 'CART.TITLE' | translate }} <span class="item-count">({{ cart.totalItems() }})</span></h2>
        <button class="close-btn" (click)="closed.emit()" aria-label="Close cart"><i class="fas fa-times"></i></button>
      </div>

      <div class="cart-items">
        @if (cart.items().length === 0) {
          <div class="cart-empty">
            <i class="fas fa-shopping-bag empty-icon"></i>
            <p>{{ 'CART.EMPTY' | translate }}</p>
            <a routerLink="/catalog" (click)="closed.emit()" class="btn-adidas btn-white">{{ 'CART.DISCOVER' | translate }} <i class="fas fa-arrow-right rtl-flip"></i></a>
          </div>
        } @else {
          @for (item of cart.items(); track trackItem(item)) {
            <div class="cart-item">
              <div class="item-image">
                <img [src]="item.product.imageUrls[0]" [alt]="item.product.name" />
              </div>
              <div class="item-details">
                <div class="item-head">
                  <p class="item-name">{{ item.product.name }}</p>
                  <button class="remove-btn" (click)="cart.removeItem(item.product.id, item.selectedSize)" aria-label="Remove item">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
                <p class="item-meta">{{ 'CART.SIZE' | translate }}: {{ item.selectedSize }}</p>
                <div class="item-bottom">
                  <div class="qty-controls">
                    <button class="qty-btn" (click)="cart.updateQuantity(item.product.id, item.selectedSize, item.quantity - 1)">−</button>
                    <span class="qty-value">{{ item.quantity }}</span>
                    <button class="qty-btn" (click)="cart.updateQuantity(item.product.id, item.selectedSize, item.quantity + 1)">+</button>
                  </div>
                  <span class="item-price">{{ item.product.price * item.quantity | currency:'MAD ':'symbol' }}</span>
                </div>
              </div>
            </div>
          }
        }
      </div>

      @if (cart.items().length > 0) {
        <div class="drawer-footer">
          <div class="summary-row">
            <span>{{ 'CART.SUBTOTAL' | translate }}</span>
            <span class="subtotal">{{ cart.subtotal() | currency:'MAD ':'symbol' }}</span>
          </div>
          <p class="shipping-note">{{ 'CART.SHIPPING_NOTE' | translate }}</p>

          @if (auth.isAuthenticated()) {
            <a routerLink="/checkout" class="btn-adidas" (click)="closed.emit()">
              <span>{{ 'CART.CHECKOUT' | translate }}</span> <i class="fas fa-arrow-right rtl-flip"></i>
            </a>
          } @else {
            <a routerLink="/login" class="btn-adidas" (click)="closed.emit()">
              <span>{{ 'CART.LOGIN_PAY' | translate }}</span> <i class="fas fa-arrow-right rtl-flip"></i>
            </a>
          }

          <button class="btn-clear" (click)="cart.clear()">{{ 'CART.CLEAR' | translate }}</button>
        </div>
      }
    </aside>
  `,
  styleUrls: ['./cart-drawer.component.scss']
})
export class CartDrawerComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('drawer') drawer!: ElementRef<HTMLElement>;

  cart = inject(CartService);
  auth = inject(AuthService);

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']) {
      document.body.style.overflow = this.isOpen ? 'hidden' : '';
    }
  }

  trackItem(item: CartItem) {
    return `${item.product.id}-${item.selectedSize}`;
  }
}