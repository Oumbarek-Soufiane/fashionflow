import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core'; // <-- 1. IMPORTS

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div class="admin-orders">
      <div class="page-header">
        <div>
          <p class="page-eyebrow">{{ 'ADMIN_ORDERS.EYEBROW' | translate | uppercase }}</p>
          <h1 class="page-title">{{ 'ADMIN_ORDERS.TITLE' | translate }}</h1>
        </div>
      </div>
      
      <div class="status-tabs">
        <button class="status-tab" *ngFor="let s of statuses"
          [class.active]="activeStatus() === s"
          (click)="setStatus(s)">
          {{ s ? ('ADMIN_ORDERS.STATUS_' + s | translate) : ('ADMIN_ORDERS.STATUS_ALL' | translate) }}
        </button>
      </div>

      <div class="orders-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ 'ADMIN_ORDERS.TH_ORDER_ID' | translate }}</th>
              <th>{{ 'ADMIN_ORDERS.TH_CUSTOMER' | translate }}</th>
              <th>{{ 'ADMIN_ORDERS.TH_ITEMS' | translate }}</th>
              <th>{{ 'ADMIN_ORDERS.TH_TOTAL' | translate }}</th>
              <th>{{ 'ADMIN_ORDERS.TH_STATUS' | translate }}</th>
              <th>{{ 'ADMIN_ORDERS.TH_DATE' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let o of orders()">
              <td class="mono-cell" dir="ltr">#{{ o.id.slice(0,8) }}</td>
              <td class="cust">{{ o.shippingAddress?.fullName || '—' }}</td>
              <td class="mono-cell" dir="ltr">{{ o.items?.length || 0 }} {{ 'ADMIN_ORDERS.ITEMS_COUNT' | translate }}</td>
              <td class="price-cell">{{ o.totalAmount | currency }}</td>
              <td>
                <select class="status-select" [value]="o.status" (change)="updateStatus(o.id, $event)">
                  <option *ngFor="let s of orderStatuses" [value]="s" [selected]="o.status === s">
                    {{ 'ADMIN_ORDERS.STATUS_' + s | translate }}
                  </option>
                </select>
              </td>
              <td class="mono-cell muted" dir="ltr">{{ o.createdAt | date:'MMM d, y' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styleUrls: ['./admin-orders.component.scss'],
})
export class AdminOrdersComponent implements OnInit {
  private http = inject(HttpClient);
  private translate = inject(TranslateService); // <-- 3. INJECT SERVICE

  orders = signal<any[]>([]);
  activeStatus = signal('');
  
  readonly statuses = ['', 'PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  readonly orderStatuses = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  ngOnInit() { this.loadOrders(); }

  setStatus(s: string) { 
    this.activeStatus.set(s); 
    this.loadOrders(); 
  }

  loadOrders() {
    let url = 'http://localhost:8080/api/orders';
    if (this.activeStatus()) {
      url += `?status=${this.activeStatus()}`;
    }

    this.http.get<any>(url).subscribe({
      next: page => this.orders.set(page.content || []),
      error: () => this.orders.set([]),
    });
  }

  updateStatus(orderId: string, event: Event) {
    const status = (event.target as HTMLSelectElement).value;
    this.http.patch(`http://localhost:8080/api/orders/${orderId}/status`, { status }).subscribe();
  }
}