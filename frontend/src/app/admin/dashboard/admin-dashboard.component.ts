import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core'; // <-- 1. IMPORTS

interface DashboardStats {
  totalRevenue: number; revenueGrowth: number; totalOrders: number;
  ordersGrowth: number; totalProducts: number; totalUsers: number;
  pendingOrders: number; lowStockCount: number;
}
interface RecentOrder {
  id: string; customerName: string; totalAmount: number; status: string; createdAt: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div class="dashboard">
      
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'ADMIN_DASHBOARD.TITLE' | translate }}</h1>
        </div>
        <span class="date-badge">{{ today | date:'fullDate':'':translate.currentLang | uppercase }}</span>
      </div>

      <div class="kpi-grid" *ngIf="stats()">
        <div class="kpi-card">
          <div class="kpi-icon"><i class="fas fa-sack-dollar"></i></div>
          <div class="kpi-content">
            <p class="kpi-label">{{ 'ADMIN_DASHBOARD.TOTAL_REVENUE' | translate }}</p>
            <p class="kpi-value">{{ stats()!.totalRevenue | currency }}</p>
            <p class="kpi-delta" [class.positive]="stats()!.revenueGrowth >= 0">
              <i class="fas" [class.fa-arrow-up]="stats()!.revenueGrowth >= 0" [class.fa-arrow-down]="stats()!.revenueGrowth < 0"></i>
              {{ stats()!.revenueGrowth }}{{ 'ADMIN_DASHBOARD.VS_LAST_MONTH' | translate }}
            </p>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon"><i class="fas fa-box"></i></div>
          <div class="kpi-content">
            <p class="kpi-label">{{ 'ADMIN_DASHBOARD.ORDERS' | translate }}</p>
            <p class="kpi-value">{{ stats()!.totalOrders | number }}</p>
            <p class="kpi-delta" [class.positive]="stats()!.ordersGrowth >= 0">
              <i class="fas" [class.fa-arrow-up]="stats()!.ordersGrowth >= 0" [class.fa-arrow-down]="stats()!.ordersGrowth < 0"></i>
              {{ stats()!.ordersGrowth }}{{ 'ADMIN_DASHBOARD.VS_LAST_MONTH' | translate }}
            </p>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon"><i class="fas fa-shirt"></i></div>
          <div class="kpi-content">
            <p class="kpi-label">{{ 'ADMIN_DASHBOARD.PRODUCTS' | translate }}</p>
            <p class="kpi-value">{{ stats()!.totalProducts | number }}</p>
            <p class="kpi-delta warn"><i class="fas fa-triangle-exclamation"></i> {{ stats()!.lowStockCount }} {{ 'ADMIN_DASHBOARD.LOW_STOCK' | translate }} </p>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon"><i class="fas fa-users"></i></div>
          <div class="kpi-content">
            <p class="kpi-label">{{ 'ADMIN_DASHBOARD.CLIENTS' | translate }}</p>
            <p class="kpi-value">{{ stats()!.totalUsers | number }}</p>
            <p class="kpi-delta positive"><i class="fas fa-check-circle"></i> {{ 'ADMIN_DASHBOARD.ACTIVE_ACCOUNTS' | translate }}</p>
          </div>
        </div>
      </div>

      <div class="dashboard-body">
        
        <section class="recent-orders">
          <div class="section-head">
            <h3>{{ 'ADMIN_DASHBOARD.RECENT_ORDERS' | translate }}</h3>
            <a routerLink="/admin/orders" class="btn-adidas-sm">
              {{ 'ADMIN_DASHBOARD.SEE_ALL' | translate }} <i class="fas fa-arrow-right rtl-flip"></i>
            </a>
          </div>
          
          <div class="table-wrap">
            <table class="orders-table" *ngIf="recentOrders().length > 0">
              <thead>
                <tr>
                  <th>{{ 'ADMIN_DASHBOARD.TABLE_ID' | translate }}</th>
                  <th>{{ 'ADMIN_DASHBOARD.TABLE_CLIENT' | translate }}</th>
                  <th>{{ 'ADMIN_DASHBOARD.TABLE_AMOUNT' | translate }}</th>
                  <th>{{ 'ADMIN_DASHBOARD.TABLE_STATUS' | translate }}</th>
                  <th>{{ 'ADMIN_DASHBOARD.TABLE_DATE' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let order of recentOrders()">
                  <td class="order-id" dir="ltr">#{{ order.id.slice(0,8).toUpperCase() }}</td>
                  <td class="customer-name">{{ order.customerName }}</td>
                  <td class="order-amount">{{ order.totalAmount | currency }}</td>
                  <td><span class="status-badge" [class]="order.status.toLowerCase()">{{ 'ORDERS.STATUS_' + order.status | translate }}</span></td>
                  <td class="order-date">{{ order.createdAt | date:'mediumDate':'':translate.currentLang }}</td>
                </tr>
              </tbody>
            </table>
            <div class="empty-state" *ngIf="recentOrders().length === 0">{{ 'ADMIN_DASHBOARD.NO_RECENT_ORDERS' | translate }}</div>
          </div>
        </section>

      </div>
    </div>
  `,
  styleUrls: ['./admin-dashboard.component.scss'],
})
export class AdminDashboardComponent implements OnInit {
  private http = inject(HttpClient);
  translate = inject(TranslateService); // <-- Inject TranslateService!

  stats = signal<DashboardStats | null>(null);
  recentOrders = signal<RecentOrder[]>([]);
  
  // Set to a Date object so the Angular pipe handles the formatting dynamically
  readonly today = new Date(); 

  ngOnInit() {
    this.http.get<DashboardStats>('http://localhost:8080/api/admin/stats').subscribe({
      next: s => this.stats.set(s),
      error: () => this.stats.set({ totalRevenue: 0, revenueGrowth: 0, totalOrders: 0, ordersGrowth: 0, totalProducts: 0, totalUsers: 0, pendingOrders: 0, lowStockCount: 0 }),
    });
    this.http.get<RecentOrder[]>('http://localhost:8080/api/admin/orders/recent').subscribe({
      next: orders => this.recentOrders.set(orders),
      error: () => {},
    });
  }

  retrainAI() {
    // Translating the alert using .instant()
    this.http.post('http://localhost:8080/api/recommendations/retrain', {}).subscribe(() => 
      alert(this.translate.instant('ADMIN_DASHBOARD.ALERT_AI_RETRAIN'))
    );
  }
}