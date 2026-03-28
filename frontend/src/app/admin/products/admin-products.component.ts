import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, TranslateModule],
  template: `
    <div class="admin-products">
      <div class="page-header">
        <div>
          <p class="page-eyebrow">{{ 'ADMIN_PRODUCTS.EYEBROW' | translate | uppercase }}</p>
          <h1 class="page-title">{{ 'ADMIN_PRODUCTS.TITLE' | translate }}</h1>
        </div>
        <a routerLink="/admin/products/new" class="btn-adidas">
          <span>{{ 'ADMIN_PRODUCTS.ADD_PRODUCT' | translate }}</span>
          <svg class="rtl-flip" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </a>
      </div>

      <div class="table-controls">
        <input type="text" class="search-input" [placeholder]="'ADMIN_PRODUCTS.SEARCH_PLACEHOLDER' | translate" [(ngModel)]="search" (ngModelChange)="loadProducts()" />
        
        <select class="filter-select" [(ngModel)]="catFilter" (ngModelChange)="loadProducts()">
          <option value="">{{ 'ADMIN_PRODUCTS.ALL_CATEGORIES' | translate }}</option>
          <option *ngFor="let c of dbCategories()" [value]="c.id">{{ c.name }}</option>
        </select>
      </div>

      <div class="products-table-wrap" *ngIf="!loading()">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ 'ADMIN_PRODUCTS.TH_PRODUCT' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_CATEGORY' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_PRICE' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_STOCK' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_RATING' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_ACTIONS' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of products()">
              <td>
                <div class="product-cell">
                  <img [src]="p.imageUrls?.[0] || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=100&q=60'" [alt]="p.name" class="product-thumb" />
                  <div>
                    <p class="product-name">{{ p.name }}</p>
                    <p class="product-id" dir="ltr">#{{ p.id?.slice(0,8) }}...</p>
                  </div>
                </div>
              </td>
             <td><span class="cat-tag">{{ p.category?.name || '---' }}</span></td>
              <td class="price-cell">{{ p.price | currency }}</td>
              <td>
                <span class="stock-badge" [class.low]="p.stockQuantity < 5" [class.out]="p.stockQuantity === 0">
                  {{ p.stockQuantity === 0 ? ('ADMIN_PRODUCTS.OUT_OF_STOCK' | translate) : p.stockQuantity }}
                </span>
              </td>
              <td class="rating-cell" dir="ltr">★ {{ p.averageRating | number:'1.1-1' }}</td>
              <td>
                <div class="action-btns">
                  <a [routerLink]="['/admin/products', p.id, 'edit']" class="action-btn edit">{{ 'ADMIN_PRODUCTS.BTN_EDIT' | translate }}</a>
                  <button class="action-btn delete" (click)="deleteProduct(p)">{{ 'ADMIN_PRODUCTS.BTN_DELETE' | translate }}</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="loading" *ngIf="loading()">{{ 'ADMIN_PRODUCTS.LOADING' | translate }}</div>
    </div>
  `,
  styleUrls: ['./admin-products.component.scss'],
})
export class AdminProductsComponent implements OnInit {
  private http = inject(HttpClient);
  private translate = inject(TranslateService); 
  
  products = signal<any[]>([]);
  dbCategories = signal<any[]>([]); // <-- NEW: Replaces the hardcoded array
  loading = signal(true);
  search = '';
  catFilter = ''; // This will now hold the category UUID
  
  ngOnInit() { 
    this.loadCategories(); // Fetch categories for the dropdown
    this.loadProducts(); 
  }

  loadCategories() {
    this.http.get<any[]>('http://localhost:8080/api/categories').subscribe({
      next: (data) => this.dbCategories.set(data),
      error: (err) => console.error('Failed to load categories', err)
    });
  }

  loadProducts() {
    this.loading.set(true);
    let url = `http://localhost:8080/api/products?pageSize=50`;
    if (this.search) url += `&search=${this.search}`;
    // Because catFilter is now a UUID from the dropdown, the backend will filter perfectly
    if (this.catFilter) url += `&categories=${this.catFilter}`; 
    
    this.http.get<any>(url).subscribe({
      next: page => { this.products.set(page.content || []); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  deleteProduct(product: any) {
    const confirmMessage = this.translate.instant('ADMIN_PRODUCTS.CONFIRM_DELETE', { name: product.name });
    
    if (!confirm(confirmMessage)) return;
    
    this.http.delete(`http://localhost:8080/api/products/${product.id}`).subscribe(() => {
      this.products.update(ps => ps.filter(p => p.id !== product.id));
    });
  }
}