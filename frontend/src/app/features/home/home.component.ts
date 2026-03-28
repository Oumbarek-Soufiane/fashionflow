import {
  Component, OnInit, AfterViewInit, inject, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { ProductService } from '../../core/services/product.service';
import { RecommendationService } from '../../core/services/services';
import { AuthService } from '../../core/services/auth.service';
import { Product } from '../../core/models';
import {
  animateHero, revealProductCards, revealRecommendationCards,
} from '../../shared/animations/gsap.animations';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ProductCardComponent, TranslateModule],
  template: `
    <section class="hero">
      <div class="hero-media">
        <img src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1600&q=85"
          alt="New Collection" class="hero-img" />
        <div class="hero-overlay"></div>
      </div>

      <div class="hero-content">
        <p class="hero-eyebrow hero-eyebrow-anim">{{ 'HOME.HERO.EYEBROW' | translate:{year: year} }}</p>
        <h1 class="hero-title">
          <span class="hero-word">{{ 'HOME.HERO.W1' | translate }}</span>
          <span class="hero-word">{{ 'HOME.HERO.W2' | translate }}</span>
          <span class="hero-word hero-word-outline">{{ 'HOME.HERO.W3' | translate }}</span>
        </h1>
        <p class="hero-sub hero-sub-anim">
          {{ 'HOME.HERO.SUB' | translate }}
        </p>
        <div class="hero-btns hero-btns-anim">
          <a routerLink="/catalog" class="btn-primary-hero">{{ 'HOME.HERO.SHOP_NOW' | translate }}</a>
          <a routerLink="/catalog" [queryParams]="{sortBy:'newest'}" class="btn-ghost-hero">{{ 'HOME.HERO.NEW_ARRIVALS' | translate }}</a>
        </div>
      </div>
    </section>

    <section class="cat-strip">
      <a *ngFor="let cat of categoryCards" class="cat-item"
        [routerLink]="['/catalog']" [queryParams]="{category: cat.value}">
        <div class="cat-img-wrap">
          <img [src]="cat.image" [alt]="cat.nameKey | translate" />
          <div class="cat-hover-overlay"></div>
        </div>
        <div class="cat-label">
          <span class="cat-name">{{ cat.nameKey | translate }}</span>
          <span class="cat-count">{{ 'HOME.CATS.SHOP_NOW' | translate }}</span>
        </div>
      </a>
    </section>

    <section class="feature-banner">
      <div class="feature-left">
        <img src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=900&q=85" alt="Featured" />
        <img src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=436&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" alt="Featured" />
        <img src="https://media.istockphoto.com/id/2149967760/photo/close-up-of-young-cool-attitude-man-posing-wearing-vibrant-clothe-and-stylish-glasses-posing.jpg?s=1024x1024&w=is&k=20&c=os_GliDXBx2x6r1592qXKNaS5VimqA4h-g7UPjArZEM=" alt="Featured" />
        <div class="feature-text">
          <p class="feature-tag">{{ 'HOME.FEATURED.TAG' | translate }}</p>
          <h2 class="feature-title">{{ 'HOME.FEATURED.TITLE_1' | translate }}<br>{{ 'HOME.FEATURED.TITLE_2' | translate }}</h2>
          <a routerLink="/catalog" [queryParams]="{category:'OUTERWEAR'}" class="btn-white">{{ 'HOME.FEATURED.SHOP_NOW' | translate }}</a>
        </div>
      </div>
      <div class="feature-right">
        <div class="feature-small">
          <img src="https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&q=80" alt="Dresses" />
          <div class="feature-small-text">
            <p class="feature-tag">{{ 'HOME.FEATURED.NEW_IN' | translate }}</p>
            <h3>{{ 'HOME.FEATURED.SUMMER_DRESSES' | translate }}</h3>
            <a routerLink="/catalog" [queryParams]="{category:'DRESSES'}" class="btn-black-sm">{{ 'HOME.FEATURED.EXPLORE' | translate }}</a>
          </div>
        </div>
        <div class="feature-small">
          <img src="https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80" alt="Bottoms" />
          <div class="feature-small-text">
            <p class="feature-tag">{{ 'HOME.FEATURED.BESTSELLER' | translate }}</p>
            <h3>{{ 'HOME.FEATURED.TAILORED' | translate }}</h3>
            <a routerLink="/catalog" [queryParams]="{category:'BOTTOMS'}" class="btn-black-sm">{{ 'HOME.FEATURED.EXPLORE' | translate }}</a>
          </div>
        </div>
      </div>
    </section>

    <section class="new-arrivals">
      <div class="section-header">
        <div>
          <h2 class="section-title">{{ 'HOME.NEW_ARRIVALS.TITLE' | translate }}</h2>
          <p class="section-sub">{{ 'HOME.NEW_ARRIVALS.SUB' | translate }}</p>
        </div>
        <a routerLink="/catalog" [queryParams]="{sortBy:'newest'}" class="link-all">
          {{ 'HOME.NEW_ARRIVALS.VIEW_ALL' | translate }}
        </a>
      </div>
      <div class="products-grid">
        <app-product-card *ngFor="let p of newProducts()" [product]="p" />
      </div>
    </section>

    <section class="reco-section">
      <div class="section-header">
        <div>
          <div class="ai-chip" *ngIf="auth.isUser()">
            <span class="ai-dot"></span> {{ 'HOME.AI.BADGE' | translate }}
          </div>
          <h2 class="section-title">
            {{ auth.isUser() ? ('HOME.AI.PICKED' | translate) : ('HOME.AI.TRENDING' | translate) }}
          </h2>
        </div>
        <div class="reco-controls">
          <button class="reco-arrow" (click)="slideLeft()">←</button>
          <button class="reco-arrow" (click)="slideRight()">→</button>
        </div>
      </div>

      <p class="reco-guest" *ngIf="!auth.isUser()">
        <a routerLink="/login">{{ 'HOME.AI.SIGN_IN' | translate }}</a>{{ 'HOME.AI.GUEST_MSG' | translate }}
      </p>

      <div class="reco-track">
        <div class="reco-scroll" [style.transform]="'translateX(-' + recoOffset() + 'px)'">
          <div class="reco-card" *ngFor="let p of recoProducts()">
           <div class="reco-image">
              <a [routerLink]="['/product', p.id]">
                <img [src]="p.imageUrls[0] || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80'"
                  [alt]="p.name" />
              </a>
              <span class="reco-sale-badge" *ngIf="p.isSale && p.stockQuantity > 0">{{ 'PRODUCT.SALE_BADGE' | translate }}</span>
              <span class="reco-out-badge" *ngIf="p.stockQuantity === 0">{{ 'PRODUCT.OUT_OF_STOCK' | translate }}</span>
            </div>
            <div class="reco-info">
              <p class="reco-name">{{ p.name }}</p>
              <p class="reco-cat">{{ p.category?.name }}</p>
              <p class="reco-price">{{ p.price | currency }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="promo-tiles">
      <div class="promo-tile" *ngFor="let f of features">
        <div class="promo-icon">{{ f.icon }}</div>
        <p class="promo-title">{{ f.titleKey | translate }}</p>
        <p class="promo-desc">{{ f.descKey | translate }}</p>
      </div>
    </section>
  `,
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit, AfterViewInit {
  private productSvc = inject(ProductService);
  private recoSvc    = inject(RecommendationService);
  auth               = inject(AuthService);

  newProducts  = signal<Product[]>([]);
  recoProducts = signal<Product[]>([]);
  recoOffset   = signal(0);

  readonly year = new Date().getFullYear();

  // Replaced hardcoded names with translation keys
  readonly categoryCards = [
    { nameKey: 'HOME.CATS.TOPS',       value: 'TOPS',       image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80' },
    { nameKey: 'HOME.CATS.BOTTOMS',    value: 'BOTTOMS',    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500&q=80' },
    { nameKey: 'HOME.CATS.DRESSES',    value: 'DRESSES',    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500&q=80' },
    { nameKey: 'HOME.CATS.OUTERWEAR',  value: 'OUTERWEAR',  image: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=500&q=80' },
    { nameKey: 'HOME.CATS.ACCESSORIES',value: 'ACCESSORIES',image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=500&q=80' },
  ];

  // Replaced hardcoded titles and descriptions with translation keys
  readonly features = [
    { icon: '🚚', titleKey: 'HOME.PROMO.DELIVERY_TITLE', descKey: 'HOME.PROMO.DELIVERY_DESC' },
    { icon: '↩',  titleKey: 'HOME.PROMO.RETURNS_TITLE',  descKey: 'HOME.PROMO.RETURNS_DESC' },
    { icon: '🔒', titleKey: 'HOME.PROMO.SECURE_TITLE',   descKey: 'HOME.PROMO.SECURE_DESC' },
    { icon: '♻',  titleKey: 'HOME.PROMO.ECO_TITLE',      descKey: 'HOME.PROMO.ECO_DESC' },
  ];

  ngOnInit() {
    this.productSvc.getProducts({ sortBy: 'newest', pageSize: 8 }).subscribe(p => {
      this.newProducts.set(p.content);
      setTimeout(() => revealProductCards('.new-arrivals .products-grid'), 100);
    });

    const reco$ = this.auth.isUser()
      ? this.recoSvc.getPersonalized(12)
      : this.recoSvc.getTrending(12);

    reco$.subscribe(r => {
      this.recoProducts.set(r.products);
      setTimeout(() => revealRecommendationCards(), 100);
    });
  }

  ngAfterViewInit() {
    animateHero();
  }

  slideLeft() {
    this.recoOffset.update(v => Math.max(0, v - 480));
  }

  slideRight() {
    const max = Math.max(0, this.recoProducts().length * 240 - 960);
    this.recoOffset.update(v => Math.min(max, v + 480));
  }
}