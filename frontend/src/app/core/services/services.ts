import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  RecommendationResponse, Order, CheckoutRequest,
  PaymentIntentResponse, PagedResponse,
} from '../models';

// ─── Recommendation Service ───────────────────────────────
@Injectable({ providedIn: 'root' })
export class RecommendationService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiUrl}/recommendations`;

  /** Personalized — requires ROLE_USER */
  getPersonalized(topK = 10): Observable<RecommendationResponse> {
    return this.http.get<RecommendationResponse>(`${this.API}/personal?topK=${topK}`);
  }

  /** Trending — public, also used for guests */
  getTrending(topK = 10): Observable<RecommendationResponse> {
    return this.http.get<RecommendationResponse>(`${this.API}/trending?topK=${topK}`);
  }

  /** Similar products on a product detail page */
  getSimilar(productId: string, topK = 6): Observable<RecommendationResponse> {
    return this.http.get<RecommendationResponse>(
      `${this.API}/similar/${productId}?topK=${topK}`
    );
  }
}

// ─── Order Service ────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiUrl}/orders`;

  createOrder(request: CheckoutRequest): Observable<Order> {
    return this.http.post<Order>(this.API, request);
  }

  getMyOrders(): Observable<PagedResponse<Order>> {
    return this.http.get<PagedResponse<Order>>(`${this.API}/my`);
  }

  getOrderById(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.API}/${id}`);
  }

  // Admin
  getAllOrders(page = 0): Observable<PagedResponse<Order>> {
    return this.http.get<PagedResponse<Order>>(`${this.API}?page=${page}`);
  }

  updateOrderStatus(id: string, status: string): Observable<Order> {
    return this.http.patch<Order>(`${this.API}/${id}/status`, { status });
  }
}

// ─── Payment Service ──────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiUrl}/payments`;

  createPaymentIntent(amount: number, currency = 'usd'): Observable<PaymentIntentResponse> {
    return this.http.post<PaymentIntentResponse>(`${this.API}/intent`, { amount, currency });
  }

  confirmPayment(paymentIntentId: string, orderId: string): Observable<void> {
    return this.http.post<void>(`${this.API}/confirm`, { paymentIntentId, orderId });
  }
}
