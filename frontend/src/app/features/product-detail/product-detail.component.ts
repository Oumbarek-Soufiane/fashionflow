import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http'; 
import { TranslateModule } from '@ngx-translate/core';
import { ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { AuthService } from '../../core/services/auth.service';
import { RecommendationService } from '../../core/services/services';
import { Product, Size } from '../../core/models';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule],
  template: `
    <main class="product-page">

      <div class="loading-wrap" *ngIf="loading()">
        <div class="loading-skeleton">
          <div class="sk-img"></div>
          <div class="sk-info">
            <div class="sk-line short"></div>
            <div class="sk-line long"></div>
            <div class="sk-line medium"></div>
          </div>
        </div>
      </div>

      <div class="error-wrap" *ngIf="error() && !loading()">
        <p>{{ 'PRODUCT_DETAIL.LOADING_ERROR' | translate }}</p>
        <a routerLink="/catalog" class="btn-back">{{ 'PRODUCT_DETAIL.BACK_TO_CATALOG' | translate }}</a>
      </div>

      <div class="product-layout" *ngIf="product() && !loading()">

        <div class="images-col">
          <div class="thumb-strip" *ngIf="product()!.imageUrls.length > 1">
            <button
              *ngFor="let url of product()!.imageUrls; let i = index"
              class="thumb-btn"
              [class.active]="activeImg() === i"
              (click)="activeImg.set(i)">
              <img [src]="url || placeholder" [alt]="product()!.name + ' ' + (i+1)" />
            </button>
          </div>

          <div class="main-img-wrap">
            <img
              [src]="activeImageUrl()"
              [alt]="product()!.name"
              class="main-img"
            />
            <span class="img-badge sale" *ngIf="product()!.isSale">{{ 'PRODUCT.SALE_BADGE' | translate }}</span>
            <span class="img-badge new" *ngIf="product()!.isNew">{{ 'PRODUCT.NEW_BADGE' | translate }}</span>
          </div>
        </div>

        <div class="info-col">
          <nav class="breadcrumb">
            <a routerLink="/">{{ 'PRODUCT_DETAIL.HOME' | translate }}</a>
            <span>›</span>
            <a routerLink="/catalog">{{ 'PRODUCT_DETAIL.CATALOG' | translate }}</a>
            <span>›</span>
            <a routerLink="/catalog" [queryParams]="{category: product()!.category?.id}">
              {{ product()!.category?.name }}
            </a>
          </nav>

          <h1 class="product-name">{{ product()!.name }}</h1>

          <div class="product-rating" *ngIf="product()!.reviewCount > 0">
            <div class="stars" style="color: #e5b109;">
              <span *ngFor="let s of starsArray()">{{ s }}</span>
            </div>
            <span class="rating-count">({{ product()!.reviewCount }} {{ 'PRODUCT_DETAIL.REVIEWS' | translate }})</span>
          </div>

          <div class="product-price-row">
            <span class="price" [class.sale]="product()!.isSale">
              {{ product()!.price | currency }}
            </span>
            <span class="original-price" *ngIf="product()!.originalPrice">
              {{ product()!.originalPrice | currency }}
            </span>
            <span class="save-badge" *ngIf="product()!.originalPrice">
              {{ 'PRODUCT_DETAIL.SAVE' | translate:{pct: savePct()} }}
            </span>
          </div>

          <div class="divider"></div>

          <div class="size-section">
            <div class="size-header">
              <span class="size-label">{{ 'PRODUCT_DETAIL.SIZE_LABEL' | translate }}</span>
              <span class="size-selected" *ngIf="selectedSize()">{{ selectedSize() }}</span>
              <span class="size-guide">{{ 'PRODUCT_DETAIL.SIZE_GUIDE' | translate }}</span>
            </div>

            <div class="size-grid">
              <button
                *ngFor="let size of product()!.sizes"
                class="size-btn"
                [class.selected]="selectedSize() === size"
                [class.unavailable]="product()!.stockQuantity === 0"
                (click)="selectSize(size)">
                {{ size }}
              </button>
            </div>

            <p class="size-error" *ngIf="sizeError()">
              {{ 'PRODUCT_DETAIL.SIZE_ERROR' | translate }}
            </p>
          </div>

          <div class="stock-indicator" *ngIf="product()!.stockQuantity <= 5 && product()!.stockQuantity > 0">
            <span class="stock-dot"></span>
            {{ 'PRODUCT_DETAIL.LOW_STOCK' | translate:{qty: product()!.stockQuantity} }}
          </div>
          <div class="stock-indicator out" *ngIf="product()!.stockQuantity === 0">
            <span class="stock-dot out"></span>
            {{ 'PRODUCT_DETAIL.OUT_OF_STOCK_TEXT' | translate }}
          </div>

          <div class="cta-row" *ngIf="auth.isUser()">
            <button
              class="btn-add-cart"
              [class.added]="addedToCart()"
              [disabled]="product()!.stockQuantity === 0"
              (click)="addToCart()">
              <span *ngIf="!addedToCart()">
                {{ product()!.stockQuantity === 0 ? ('PRODUCT.OUT_OF_STOCK' | translate) : ('PRODUCT.ADD_TO_CART' | translate) }}
              </span>
              <span *ngIf="addedToCart()">{{ 'PRODUCT.ADDED' | translate }}</span>
            </button>
            <button class="btn-wishlist" (click)="wishlisted.set(!wishlisted())"
              [class.active]="wishlisted()" [title]="'PRODUCT_DETAIL.ADD_TO_WISHLIST' | translate">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                [attr.stroke]="wishlisted() ? 'none' : 'currentColor'"
                [attr.fill]="wishlisted() ? '#d40000' : 'none'" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
          </div>

          <div *ngIf="!auth.isUser()">
            <a routerLink="/login" class="btn-add-cart">{{ 'PRODUCT_DETAIL.SIGN_IN_PURCHASE' | translate }}</a>
          </div>

          <div class="divider"></div>

          <div class="accordion">
            <button class="accordion-btn" (click)="descOpen.set(!descOpen())">
              <span>{{ 'PRODUCT_DETAIL.DESC_TAB' | translate }}</span>
              <span class="acc-icon">{{ descOpen() ? '−' : '+' }}</span>
            </button>
            <div class="accordion-body" *ngIf="descOpen()">
              <p>{{ product()!.description || ('PRODUCT_DETAIL.DESC_FALLBACK' | translate) }}</p>
            </div>
          </div>

          <div class="accordion">
            <button class="accordion-btn" (click)="shippingOpen.set(!shippingOpen())">
              <span>{{ 'PRODUCT_DETAIL.SHIPPING_TAB' | translate }}</span>
              <span class="acc-icon">{{ shippingOpen() ? '−' : '+' }}</span>
            </button>
            <div class="accordion-body" *ngIf="shippingOpen()">
              <p>{{ 'PRODUCT_DETAIL.SHIPPING_INFO_1' | translate }}</p>
              <p>{{ 'PRODUCT_DETAIL.SHIPPING_INFO_2' | translate }}</p>
            </div>
          </div>

          <div class="divider"></div>

          <div class="reviews-section" style="padding: 1rem 0;">
            <h3 style="font-size: 1.1rem; font-weight: bold; margin-bottom: 10px;">{{ 'PRODUCT_DETAIL.RATE_THIS_PRODUCT' | translate }}</h3>
            
            <div *ngIf="auth.isUser()">
              <div *ngIf="!ratingSuccess()" style="display: flex; align-items: center; gap: 15px;">
                <div dir="ltr" style="display: flex; gap: 4px;">
                  <span *ngFor="let star of [1,2,3,4,5]" 
                        (mouseenter)="hoveredStar.set(star)"
                        (mouseleave)="hoveredStar.set(0)"
                        (click)="selectedStar.set(star)"
                        style="cursor: pointer; font-size: 2rem; transition: color 0.2s;"
                        [style.color]="star <= (hoveredStar() || selectedStar()) ? '#e5b109' : '#e0e0e0'">
                    ★
                  </span>
                </div>
                
                <button class="btn-adidas" style="padding: 8px 16px; min-height: 40px;" 
                        [disabled]="selectedStar() === 0 || ratingSubmitting()" 
                        (click)="submitRating()">
                  <span *ngIf="!ratingSubmitting()">{{ 'PRODUCT_DETAIL.SUBMIT_RATING' | translate }}</span>
                  <span *ngIf="ratingSubmitting()" class="spinner-sm"></span>
                </button>
              </div>

              <p *ngIf="ratingSuccess()" style="color: #007f00; font-weight: bold; margin-top: 10px;">✓ {{ 'PRODUCT_DETAIL.RATING_SUCCESS' | translate }}</p>
              <p *ngIf="ratingError()" style="color: #d40000; margin-top: 10px;">{{ 'PRODUCT_DETAIL.RATING_ERROR' | translate }}</p>
            </div>

            <div *ngIf="!auth.isUser()">
              <p style="color: #767677;">{{ 'PRODUCT_DETAIL.LOGIN_TO_RATE' | translate }}</p>
            </div>
          </div>

        </div>
      </div>

      <section class="similar-section" *ngIf="similarProducts().length > 0 && !loading()">
        <div class="similar-header">
          <h2 class="similar-title">{{ 'PRODUCT_DETAIL.SIMILAR_TITLE' | translate }}</h2>
          <a routerLink="/catalog" [queryParams]="{category: product()?.category?.id}" class="see-all">
            {{ 'PRODUCT_DETAIL.SEE_ALL' | translate }}
          </a>
        </div>
        <div class="similar-grid">
          <div class="similar-card" *ngFor="let p of similarProducts()">
            <a [routerLink]="['/product', p.id]" class="similar-img-link">
              <img [src]="p.imageUrls[0] || placeholder" [alt]="p.name" />
              <span class="sim-badge sale" *ngIf="p.isSale">{{ 'PRODUCT.SALE_BADGE' | translate }}</span>
            </a>
            <div class="similar-info">
              <p class="similar-name">{{ p.name }}</p>
              <p class="similar-cat">{{ p.category?.name }}</p>
              <p class="similar-price" [class.sale]="p.isSale">{{ p.price | currency }}</p>
            </div>
          </div>
        </div>
      </section>

    </main>
  `,
  styleUrls: ['./product-detail.component.scss'],
})
export class ProductDetailComponent implements OnInit {
  private route      = inject(ActivatedRoute);
  private productSvc = inject(ProductService);
  private cartSvc    = inject(CartService);
  private recoSvc    = inject(RecommendationService);
  private http       = inject(HttpClient); 
  auth               = inject(AuthService);

  product         = signal<Product | null>(null);
  loading         = signal(true);
  error           = signal(false);
  activeImg       = signal(0);
  selectedSize    = signal<Size | null>(null);
  addedToCart     = signal(false);
  wishlisted      = signal(false);
  sizeError       = signal(false);
  descOpen        = signal(true);
  shippingOpen    = signal(false);
  similarProducts = signal<Product[]>([]);

  hoveredStar      = signal(0);
  selectedStar     = signal(0);
  ratingSubmitting = signal(false);
  ratingSuccess    = signal(false);
  ratingError      = signal(false);

  readonly placeholder = 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80';

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id')!;
      this.loadProductData(id);
    });
  }

  loadProductData(id: string) {
    this.loading.set(true);
    this.error.set(false);
    this.activeImg.set(0);
    this.selectedSize.set(null);
    this.ratingSuccess.set(false);
    this.selectedStar.set(0);

    this.productSvc.getProductById(id).subscribe({
      next: p => {
        this.product.set(p);
        this.loading.set(false);
        this.productSvc.trackView(id).subscribe();
        this.recoSvc.getSimilar(id, 4).subscribe({
          next: r => this.similarProducts.set(r.products.filter(sp => sp.id !== id)),
          error: () => {},
        });
      },
      error: () => { this.error.set(true); this.loading.set(false); }
    });
  }

  submitRating() {
    const p = this.product();
    if (!p || this.selectedStar() === 0) return;

    this.ratingSubmitting.set(true);
    this.ratingError.set(false);

    this.http.post(`http://localhost:8080/api/products/${p.id}/rate?rating=${this.selectedStar()}`, {}).subscribe({
      next: () => {
        this.ratingSubmitting.set(false);
        this.ratingSuccess.set(true);
        
        this.productSvc.getProductById(p.id).subscribe(updatedProduct => {
           this.product.set(updatedProduct);
        });
      },
      error: () => {
        this.ratingSubmitting.set(false);
        this.ratingError.set(true);
      }
    });
  }

  activeImageUrl() {
    const p = this.product();
    if (!p || !p.imageUrls.length) return this.placeholder;
    return p.imageUrls[this.activeImg()] || this.placeholder;
  }

  selectSize(size: Size) {
    this.selectedSize.set(size);
    this.sizeError.set(false);
  }

  addToCart() {
    if (!this.selectedSize()) { this.sizeError.set(true); return; }
    if (!this.product()) return;
    this.cartSvc.addItem(this.product()!, this.selectedSize()!);
    this.productSvc.trackCartAdd(this.product()!.id).subscribe();
    this.addedToCart.set(true);
    setTimeout(() => this.addedToCart.set(false), 2500);
  }

  savePct(): number {
    const p = this.product();
    if (!p?.originalPrice) return 0;
    return Math.round((1 - p.price / p.originalPrice) * 100);
  }

  starsArray(): string[] {
    const p = this.product();
    if (!p) return [];
    const full = Math.floor(p.averageRating || 0);
    const half = (p.averageRating || 0) % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return [...Array(full).fill('★'), ...(half ? ['½'] : []), ...Array(empty).fill('☆')];
  }
}