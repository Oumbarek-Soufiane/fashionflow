import {
  Component, OnInit, OnDestroy, inject, signal, computed, AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service'; // <-- ADDED
import { Product, ProductFilterRequest, Category, Size } from '../../core/models';
import { revealProductCards, refreshScrollTriggers } from '../../shared/animations/gsap.animations';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, ProductCardComponent, TranslateModule],
  template: `
    <main class="catalog-page">

      <div class="catalog-topbar">
        <div class="catalog-topbar-inner">
          <div class="breadcrumb">
            <span>{{ 'PRODUCT_DETAIL.HOME' | translate }}</span>
            <span class="bc-sep rtl-flip">›</span>
            <span class="bc-active">
              {{ activeCategories().length === 1 ? activeCategories()[0].name : ('CATALOG.ALL_CLOTHING' | translate) }}
            </span>
          </div>
         
          <div class="topbar-right">
            <span class="result-count">{{ totalElements() }} {{ 'CATALOG.ITEMS' | translate }}</span>
            <button class="filter-toggle-btn" (click)="showFilters.set(!showFilters())">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/>
                <line x1="12" y1="18" x2="20" y2="18"/>
              </svg>
              {{ (showFilters() ? 'CATALOG.HIDE' : 'CATALOG.FILTER') | translate }}
            </button>
            <select class="sort-select" [(ngModel)]="sortBy" (ngModelChange)="loadProducts()">
              <option value="newest">{{ 'CATALOG.SORT_NEWEST' | translate }}</option>
              <option value="price_asc">{{ 'CATALOG.SORT_PRICE_ASC' | translate }}</option>
              <option value="price_desc">{{ 'CATALOG.SORT_PRICE_DESC' | translate }}</option>
              <option value="rating">{{ 'CATALOG.SORT_RATING' | translate }}</option>
              <option value="popular">{{ 'CATALOG.SORT_POPULAR' | translate }}</option>
            </select>
          </div>
        </div>
      </div>

      <div class="catalog-body">

        <aside class="filter-sidebar" [class.visible]="showFilters()">
          <div class="filter-header">
            <span class="filter-title">{{ 'CATALOG.FILTER' | translate }}</span>
            <button class="clear-all" (click)="resetFilters()"
              *ngIf="hasActiveFilters()">{{ 'CATALOG.CLEAR_ALL' | translate }}</button>
          </div>

          <div class="filter-group">
            <button class="filter-group-toggle" (click)="toggleGroup('search')">
              {{ 'CATALOG.SEARCH' | translate }} <span>{{ openGroups['search'] ? '−' : '+' }}</span>
            </button>
            <div class="filter-group-body" *ngIf="openGroups['search']">
              <div class="search-filter-wrap">
                <input type="text" class="filter-search-input"
                  [placeholder]="'CATALOG.SEARCH_PLACEHOLDER' | translate" [(ngModel)]="searchQuery"
                  (ngModelChange)="onSearchChange($event)" />
              </div>
            </div>
          </div>

          <div class="filter-group">
            <button class="filter-group-toggle" (click)="toggleGroup('cat')">
              {{ 'CATALOG.CATEGORY' | translate }} <span>{{ openGroups['cat'] ? '−' : '+' }}</span>
            </button>
            <div class="filter-group-body" *ngIf="openGroups['cat']">
              <label class="filter-check" *ngFor="let cat of categories()">
                <input type="checkbox" [checked]="isCategoryActive(cat)"
                  (change)="toggleCategory(cat)" />
                <span>{{ cat.name }}</span>
                <span class="filter-check-box"></span>
              </label>
            </div>
          </div>

          <div class="filter-group">
            <button class="filter-group-toggle" (click)="toggleGroup('size')">
              {{ 'CATALOG.SIZE' | translate }} <span>{{ openGroups['size'] ? '−' : '+' }}</span>
            </button>
            <div class="filter-group-body" *ngIf="openGroups['size']">
              <div class="size-filter-grid">
                <button *ngFor="let size of sizes" class="size-filter-btn"
                  [class.active]="activeSizes().includes(size)"
                  (click)="toggleSize(size)">{{ size }}</button>
              </div>
            </div>
          </div>

          <div class="filter-group">
            <button class="filter-group-toggle" (click)="toggleGroup('price')">
              {{ 'CATALOG.PRICE' | translate }} <span>{{ openGroups['price'] ? '−' : '+' }}</span>
            </button>
            <div class="filter-group-body" *ngIf="openGroups['price']">
              <div class="price-display">
                <span>$ {{ minPriceVal }}</span>
              </div>
              <div class="price-ranges">
                <input type="range" [min]="0" [max]="1000" [step]="10"
                  [(ngModel)]="minPriceVal" (ngModelChange)="applyFilters()" class="price-range-input" />
                <input type="range" [min]="0" [max]="1000" [step]="10"
                  [(ngModel)]="maxPriceVal" (ngModelChange)="applyFilters()" class="price-range-input" />
              </div>
              <div class="price-presets">
                <button class="price-preset" (click)="setPricePreset(0, 50)">{{ 'CATALOG.PRESET_UNDER_50' | translate }}</button>
                <button class="price-preset" (click)="setPricePreset(50, 150)">{{ 'CATALOG.PRESET_50_150' | translate }}</button>
                <button class="price-preset" (click)="setPricePreset(150, 1000)">{{ 'CATALOG.PRESET_OVER_150' | translate }}</button>
              </div>
            </div>
          </div>
        </aside>

        <section class="products-area">

          <div class="active-filters" *ngIf="hasActiveFilters()">
            <span class="filter-chip" *ngFor="let cat of activeCategories()">
              {{ cat.name }}
              <button (click)="toggleCategory(cat)">×</button>
            </span>
            
            <span class="filter-chip" *ngFor="let s of activeSizes()">
              {{ s }}
              <button (click)="toggleSize(s)">×</button>
            </span>
            <span class="filter-chip" *ngIf="minPriceVal > 0 || maxPriceVal < 1000">
              \${{ minPriceVal }}–\${{ maxPriceVal }}
              <button (click)="minPriceVal=0; maxPriceVal=1000; applyFilters()">×</button>
            </span>
          </div>
          
          <div class="products-grid" *ngIf="loading()">
            <div class="skeleton" *ngFor="let s of skeletons">
              <div class="skeleton-img"></div>
              <div class="skeleton-text short"></div>
              <div class="skeleton-text"></div>
              <div class="skeleton-text medium"></div>
            </div>
          </div>

          <div class="products-grid" *ngIf="!loading() && products().length > 0">
            <app-product-card *ngFor="let p of products()" [product]="p" />
          </div>

          <div class="no-results" *ngIf="!loading() && products().length === 0">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <p>{{ 'CATALOG.NO_RESULTS' | translate }}</p>
            <button class="btn-reset" (click)="resetFilters()">{{ 'CATALOG.CLEAR_FILTERS' | translate }}</button>
          </div>

          <div class="pagination" *ngIf="totalPages() > 1 && !loading()">
            <button class="page-btn" [disabled]="currentPage() === 0"
              (click)="changePage(currentPage() - 1)">
              <span class="rtl-flip">←</span> {{ 'CATALOG.PREV_PAGE' | translate }}
            </button>
            <span class="page-info" dir="ltr">{{ currentPage() + 1 }} / {{ totalPages() }}</span>
            <button class="page-btn" [disabled]="currentPage() === totalPages() - 1"
              (click)="changePage(currentPage() + 1)">
              {{ 'CATALOG.NEXT_PAGE' | translate }} <span class="rtl-flip">→</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  `,
  styleUrls: ['./catalog.component.scss'],
})
export class CatalogComponent implements OnInit, AfterViewInit, OnDestroy {
  private productSvc = inject(ProductService);
  private categorySvc = inject(CategoryService); // <-- ADDED
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private search$ = new Subject<string>();

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]); // <-- DB CATEGORIES
  loading = signal(true);
  totalElements = signal(0);
  totalPages = signal(0);
  currentPage = signal(0);
  activeCategories = signal<Category[]>([]);
  activeSizes = signal<Size[]>([]);
  showFilters = signal(true);

  minPriceVal = 0;
  maxPriceVal = 1000;
  sortBy = 'newest';
  searchQuery = '';

  openGroups: Record<string, boolean> = { cat: true, size: true, price: false, search: false };

  readonly sizes: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  readonly skeletons = Array(12).fill(0);

  hasActiveFilters = computed(() =>
    this.activeCategories().length > 0 ||
    this.activeSizes().length > 0 ||
    this.minPriceVal > 0 ||
    this.maxPriceVal < 1000 ||
    !!this.searchQuery
  );

  ngOnInit() {
    this.search$.pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.loadProducts());

    // 1. Fetch Categories first
    this.categorySvc.getAll().subscribe(cats => {
      this.categories.set(cats);
      
      // 2. Then check URL parameters to see if we landed on a category page
      const catParam = this.route.snapshot.queryParamMap.get('categories');
      if (catParam) {
        // Try matching by ID or exact name
        const matched = cats.find(c => c.id === catParam || c.name.toLowerCase() === catParam.toLowerCase());
        if (matched) this.activeCategories.set([matched]);
      }
      
      // 3. Finally load products with the active filters
      this.loadProducts();
    });
  }

  ngAfterViewInit() { }
  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }

  loadProducts() {
    this.loading.set(true);
    const filter: ProductFilterRequest = {
      // 👇 MAP OBJECTS TO ARRAY OF UUID STRINGS FOR THE BACKEND 👇
      categories: this.activeCategories().length ? this.activeCategories().map(c => c.id) : undefined,
      minPrice: this.minPriceVal || undefined,
      maxPrice: this.maxPriceVal < 1000 ? this.maxPriceVal : undefined,
      sizes: this.activeSizes().length ? this.activeSizes() : undefined,
      sortBy: this.sortBy as any,
      search: this.searchQuery || undefined,
      page: this.currentPage(),
      pageSize: 24,
    };
    
    this.productSvc.getProducts(filter).subscribe({
      next: page => {
        this.products.set(page.content);
        this.totalElements.set(page.totalElements);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
        setTimeout(() => { revealProductCards('.products-area .products-grid'); refreshScrollTriggers(); }, 50);
      },
      error: () => this.loading.set(false),
    });
  }

  // Helper to check if category is active by ID
  isCategoryActive(cat: Category): boolean {
    return this.activeCategories().some(c => c.id === cat.id);
  }

  toggleCategory(cat: Category) {
    if (this.isCategoryActive(cat)) {
      // Remove it
      this.activeCategories.update(cs => cs.filter(c => c.id !== cat.id));
    } else {
      // Add it
      this.activeCategories.update(cs => [...cs, cat]);
    }
    this.currentPage.set(0); 
    this.loadProducts();
  }

  toggleSize(size: Size) {
    this.activeSizes.update(ss => ss.includes(size) ? ss.filter(s => s !== size) : [...ss, size]);
    this.currentPage.set(0); this.loadProducts();
  }

  applyFilters() { this.currentPage.set(0); this.loadProducts(); }

  onSearchChange(q: string) { this.search$.next(q); }

  resetFilters() {
    this.activeCategories.set([]); this.activeSizes.set([]);
    this.minPriceVal = 0; this.maxPriceVal = 1000;
    this.sortBy = 'newest'; this.searchQuery = '';
    this.currentPage.set(0); this.loadProducts();
  }

  setPricePreset(min: number, max: number) {
    this.minPriceVal = min; this.maxPriceVal = max; this.applyFilters();
  }

  changePage(page: number) {
    this.currentPage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.loadProducts();
  }

  toggleGroup(key: string) { this.openGroups[key] = !this.openGroups[key]; }
}