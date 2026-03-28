import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrderService } from '../../core/services/services';
import { Order } from '../../core/models';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule], // <-- 2. ADD TO IMPORTS
  
  template: `
    <main class="orders-page">
      <div class="orders-header">
        <h1 class="page-title">{{ 'ORDERS.TITLE' | translate }}</h1>
        <p class="eyebrow">{{ 'ORDERS.SUBTITLE' | translate }}</p>
      </div>

      <div class="orders-body">
        @if (loading()) {
          <div class="loading-wrap">
            <span class="spinner"></span>
            <p>{{ 'ORDERS.LOADING' | translate }}</p>
          </div>
        } @else if (orders().length === 0) {
          <div class="empty-orders">
            <h2 class="empty-title">{{ 'ORDERS.EMPTY_TITLE' | translate }}</h2>
            <p class="empty-desc">{{ 'ORDERS.EMPTY_DESC' | translate }}</p>
            <a routerLink="/catalog" class="btn-brutal">
              {{ 'ORDERS.START_SHOPPING' | translate }} <span class="rtl-flip">→</span>
            </a>
          </div>
        } @else {
          <div class="orders-list">
            @for (order of orders(); track order.id) {
              <div class="order-card">
                
                <div class="order-header">
                    <div class="order-info-block">
                      <span class="info-label">{{ 'ORDERS.ORDER_NO' | translate }}</span>
                      <span class="info-value" dir="ltr">#{{ order.id.slice(0,8).toUpperCase() }}</span>
                    </div>
                    <div class="order-info-block">
                      <span class="info-label">{{ 'ORDERS.DATE' | translate }}</span>
                      <span class="info-value">{{ order.createdAt | date:'mediumDate':'':translate.currentLang }}</span>
                    </div>
                    <div class="order-info-block">
                      <span class="info-label">{{ 'ORDERS.TOTAL' | translate }}</span>
                      <span class="info-value grand-total">{{ order.totalAmount | currency }}</span>
                    </div>
                    <div class="order-info-block status-block">
                      <span class="status-badge" [class]="order.status.toLowerCase()">
                        {{ 'ORDERS.STATUS_' + order.status | translate }}
                      </span>
                    </div>
                </div>

                <div class="order-items">
                  @for (item of order.items; track item.product.id) {
                    <div class="order-item">
                      <div class="item-img-wrap">
                        <img [src]="item.product.imageUrls[0]" [alt]="item.product.name" />
                      </div>
                      <div class="item-details">
                        <p class="item-name">{{ item.product.name }}</p>
                        <p class="item-meta">
                          {{ 'ORDERS.SIZE' | translate }} {{ item.selectedSize }} &nbsp;|&nbsp; 
                          {{ 'ORDERS.QUANTITY' | translate }} {{ item.quantity }}
                        </p>
                      </div>
                      <span class="item-price">{{ item.unitPrice | currency }}</span>
                    </div>
                  }
                </div>

              </div>
            }
          </div>
        }
      </div>
    </main>
  `,
  styleUrls: ['./orders.component.scss']
})
export class OrdersComponent implements OnInit {
  private orderSvc = inject(OrderService);
  orders = signal<Order[]>([]);
  loading = signal(true);
  translate = inject(TranslateService);

  ngOnInit() {
    this.orderSvc.getMyOrders().subscribe({
      next: page => { 
        this.orders.set(page.content); 
        this.loading.set(false); 
      },
      error: () => this.loading.set(false)
    });
  }
}