import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, ProductFilterRequest, PagedResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiUrl}/products`;

  // ── Public (Guest + User) ─────────────────────────────────
  getProducts(filter: ProductFilterRequest = {}): Observable<PagedResponse<Product>> {
    let params = new HttpParams();
    if (filter.categories?.length)   params = params.set('categories', filter.categories.join(','));
    if (filter.minPrice != null)     params = params.set('minPrice', filter.minPrice);
    if (filter.maxPrice != null)     params = params.set('maxPrice', filter.maxPrice);
    if (filter.sizes?.length)        params = params.set('sizes', filter.sizes.join(','));
    if (filter.sortBy)               params = params.set('sortBy', filter.sortBy);
    if (filter.search)               params = params.set('search', filter.search);
    params = params.set('page',     filter.page     ?? 0);
    params = params.set('pageSize', filter.pageSize ?? 20);
    return this.http.get<PagedResponse<Product>>(this.API, { params });
  }

  getProductById(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.API}/${id}`);
  }

  getProductsByCategory(category: string): Observable<PagedResponse<Product>> {
    return this.getProducts({ categories: [category as any], pageSize: 20 });
  }

  // ── Admin only ────────────────────────────────────────────
  createProduct(data: Partial<Product>, images: File[]): Observable<Product> {
    const form = new FormData();
    form.append('product', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    images.forEach(img => form.append('images', img));
    return this.http.post<Product>(this.API, form);
  }

  updateProduct(id: string, data: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.API}/${id}`, data);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`);
  }

  updateStock(id: string, quantity: number): Observable<Product> {
    return this.http.patch<Product>(`${this.API}/${id}/stock`, { quantity });
  }

  // ── Behavior tracking (for AI) ────────────────────────────
  trackView(productId: string): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/behavior/view`, { productId });
  }

  trackCartAdd(productId: string): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/behavior/cart`, { productId });
  }
}
