import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core'; // <-- 1. IMPORT TRANSLATE MODULE
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, CommonModule, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div class="admin-shell">
      <aside class="admin-sidebar" [class.mini]="mini()">
        <div class="sidebar-top">
          
          <button class="mini-btn" (click)="mini.set(!mini())">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>

       <nav class="sidebar-nav">
          <p class="nav-group-label" *ngIf="!mini()">{{ 'ADMIN_LAYOUT.OVERVIEW' | translate }}</p>
          <a routerLink="/admin/dashboard" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.DASHBOARD' | translate }}</span>
          </a>

          <p class="nav-group-label" *ngIf="!mini()">{{ 'ADMIN_LAYOUT.CATALOG' | translate }}</p>
          <a routerLink="/admin/products" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
              <line x1="7" y1="7" x2="7.01" y2="7"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.PRODUCTS' | translate }}</span>
          </a>

          <a routerLink="/admin/categories" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/>
              <line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.CATEGORIES' | translate }}</span>
          </a>

          <p class="nav-group-label" *ngIf="!mini()">{{ 'ADMIN_LAYOUT.COMMERCE' | translate }}</p>
          <a routerLink="/admin/orders" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.ORDERS' | translate }}</span>
          </a>

          <a *ngIf="auth.role() === 'ADMIN'" routerLink="/admin/users" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.USERS' | translate }}</span>
          </a>
         </nav>

        <div class="sidebar-bottom">
          <a routerLink="/" class="nav-item view-site">
            <svg class="rtl-flip" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.VIEW_STORE' | translate }}</span>
          </a>
          <button class="nav-item nav-logout" (click)="auth.logout()">
            <svg class="rtl-flip" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span *ngIf="!mini()">{{ 'ADMIN_LAYOUT.SIGN_OUT' | translate }}</span>
          </button>
        </div>
      </aside>

      <main class="admin-main">
        <header class="admin-header">
          <div class="header-left">
            <p class="admin-label">{{ 'ADMIN_LAYOUT.ADMIN_PANEL' | translate }}</p>
          </div>
          <div class="header-right" *ngIf="auth.currentUser()">
            <span class="user-name">{{ auth.currentUser()?.firstName }} {{ auth.currentUser()?.lastName }}</span>
            <span class="user-role">{{ auth.role() }}</span>
          </div>
        </header>
        <div class="admin-content">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styleUrls: ['./admin-layout.component.scss'],
})
export class AdminLayoutComponent {
  auth = inject(AuthService);
  mini = signal(false);
}