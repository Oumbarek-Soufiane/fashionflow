import {
  Component, Input, Output, EventEmitter, inject, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Product, Size } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule],
  template: `
    <article class="product-card" [class.hovered]="isHovered">
      <div class="card-image"
        (mouseenter)="isHovered = true"
        (mouseleave)="isHovered = false">

        <a [routerLink]="['/product', product.id]" class="image-link">
          <img
            [src]="currentImage()"
            [alt]="product.name"
            loading="lazy"
            class="product-img"
            [class.out-of-stock-img]="product.stockQuantity === 0"
          />
        </a>

        <div class="badges">
          <span class="badge badge-sale" *ngIf="product.isSale && product.stockQuantity > 0">{{ 'PRODUCT.SALE_BADGE' | translate }}</span>
          <span class="badge badge-new" *ngIf="product.isNew && product.stockQuantity > 0">{{ 'PRODUCT.NEW_BADGE' | translate }}</span>
          <span class="badge badge-ai" *ngIf="isAiRecommended && product.stockQuantity > 0">{{ 'HOME.AI.BADGE' | translate }}</span>
          
          <span class="badge badge-out" *ngIf="product.stockQuantity === 0">{{ 'PRODUCT.OUT_OF_STOCK' | translate }}</span>
        </div>

        <button class="wishlist-btn" (click)="toggleWishlist(); $event.stopPropagation()"
          [class.active]="wishlisted()" *ngIf="auth.isUser()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>

        <div class="quick-sizes" *ngIf="auth.isUser() && isHovered">
          
          <div class="sizes-row" *ngIf="product.stockQuantity > 0">
            <button *ngFor="let size of product.sizes" class="size-dot"
              [class.selected]="selectedSize() === size"
              (click)="selectSize(size); $event.stopPropagation()">
              {{ size }}
            </button>
          </div>
          
          <button class="quick-add-btn"
            [disabled]="!selectedSize() || addedToCart() || product.stockQuantity === 0"
            (click)="addToCart(); $event.stopPropagation()"
            [class.dead-btn]="product.stockQuantity === 0">
            
            <ng-container *ngIf="product.stockQuantity > 0">
               {{ addedToCart() ? ('PRODUCT.ADDED' | translate) : (selectedSize() ? ('PRODUCT.ADD_TO_CART' | translate) : ('PRODUCT.SELECT_SIZE' | translate)) }}
            </ng-container>
            
            <ng-container *ngIf="product.stockQuantity === 0">
               {{ 'PRODUCT.OUT_OF_STOCK' | translate }}
            </ng-container>
          </button>
        </div>

        <button class="admin-btn" *ngIf="auth.isAdmin()"
          (click)="editClicked.emit(product); $event.stopPropagation()">
          {{ 'PRODUCT.EDIT' | translate }}
        </button>
      </div>

  <div class="card-info">
        
        <div class="title-row">
          <a [routerLink]="['/product', product.id]" class="product-name">
            {{ product.name }}
          </a>

          <div class="product-evaluation" *ngIf="product.averageRating !== undefined">
            <span class="rating-score">{{ product.averageRating | number:'1.1-1' }}</span>
            <div class="star-group">
              <svg *ngFor="let isFilled of getStars(product.averageRating)" class="star" [class.filled]="isFilled" [class.empty]="!isFilled" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
          </div>
        </div>
        
        <p class="product-cat">{{ product.category.name }}</p> 

        <div class="price-row">
          <span class="price" [class.sale-price]="product.isSale">
            {{ product.price | currency }}
          </span>
          <span class="original-price" *ngIf="product.originalPrice">
            {{ product.originalPrice | currency }}
          </span>
        </div>

        <div class="color-dots" *ngIf="product.imageUrls.length > 1">
          <button *ngFor="let url of product.imageUrls; let i = index"
            class="color-dot"
            [class.active]="currentImageIndex() === i"
            (click)="currentImageIndex.set(i); $event.stopPropagation()">
          </button>
        </div>
      </div>
    </article>
  `,
  styleUrls: ['./product-card.component.scss'],
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Input() isAiRecommended = false;
  @Output() editClicked = new EventEmitter<Product>();

  auth    = inject(AuthService);
  private cartSvc    = inject(CartService);
  private productSvc = inject(ProductService);

  isHovered = false;
  selectedSize       = signal<Size | null>(null);
  addedToCart        = signal(false);
  wishlisted         = signal(false);
  currentImageIndex  = signal(0);

  currentImage() {
    return this.product.imageUrls[this.currentImageIndex()]
      || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80';
  }

  selectSize(size: Size) { this.selectedSize.set(size); }

  addToCart() {
    if (!this.selectedSize() || this.product.stockQuantity === 0) return;
    this.cartSvc.addItem(this.product, this.selectedSize()!);
    this.productSvc.trackCartAdd(this.product.id).subscribe();
    this.addedToCart.set(true);
    setTimeout(() => this.addedToCart.set(false), 2500);
  }

  toggleWishlist() { this.wishlisted.update(v => !v); }

  // 🌟 NEW METHOD: Generates an array of 5 booleans (true = yellow star, false = dark star)
  getStars(evaluation?: number): boolean[] {
    const rating = Number(evaluation) || 0;
    // Creates an array of 5 elements, returning true if the index is less than the rating
    return Array.from({ length: 5 }, (_, i) => i < Math.floor(rating));
  }
}