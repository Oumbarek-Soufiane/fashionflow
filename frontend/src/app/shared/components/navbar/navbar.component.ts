import {
  Component, inject, signal, HostListener, OnInit
} from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router'; 
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CartDrawerComponent } from '../cart-drawer/cart-drawer.component';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    RouterLink, 
    RouterLinkActive, 
    CommonModule, 
    FormsModule, 
    CartDrawerComponent, 
    LanguageSwitcherComponent, 
    TranslateModule
  ],
  template: `
    <div class="promo-bar">
      <span>{{ 'NAV.PROMO_FREE' | translate }}</span>
      <span class="promo-sep">·</span>
      <span>{{ 'NAV.PROMO_SHIPPING' | translate }}</span>
    </div>

    <nav [class.scrolled]="isScrolled()">
      <div class="nav-inner">

        <a routerLink="/" class="nav-logo">
          <img src="assets/logo.png" width="220px" alt="FashionFlow Logo"/>
        </a>

        <ul class="nav-links">
          <li><a routerLink="/catalog" [queryParams]="{category:'TOPS'}" class="nav-link">{{ 'NAV.MEN' | translate }}</a></li>
          <li><a routerLink="/catalog" [queryParams]="{category:'DRESSES'}" class="nav-link">{{ 'NAV.WOMEN' | translate }}</a></li>
          <li><a routerLink="/catalog" [queryParams]="{category:'ACCESSORIES'}" class="nav-link">{{ 'NAV.ACC' | translate }}</a></li>
          <li><a routerLink="/catalog" [queryParams]="{sortBy:'newest'}" class="nav-link nav-link-sale">{{ 'NAV.NEW' | translate }}</a></li>
          <li><a routerLink="/catalog" [queryParams]="{sale:'true'}" class="nav-link nav-link-sale">{{ 'NAV.SALE' | translate }}</a></li>
        </ul>

        <div class="nav-actions">
          <app-language-switcher></app-language-switcher>
          
          <div class="account-wrap">
            
            <a *ngIf="!auth.isAuthenticated()" routerLink="/login" class="icon-btn" title="Login">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </a>

            <button *ngIf="auth.isAuthenticated()" class="icon-btn" (click)="profileOpen.set(!profileOpen())" title="Account">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </button>

            <div class="profile-dropdown" *ngIf="auth.isAuthenticated() && profileOpen()">
              <div class="profile-header">
                <p class="user-name">{{ auth.currentUser()?.firstName || 'User' }}</p>
                <p class="user-role">{{ auth.role() }}</p>
              </div>
              
              <a *ngIf="auth.role() === 'ADMIN'" routerLink="/admin" class="dropdown-item" (click)="profileOpen.set(false)">Admin Dashboard</a>
              <a *ngIf="auth.role() === 'USER'" routerLink="/orders" class="dropdown-item" (click)="profileOpen.set(false)">{{ 'NAV.MY_ORDERS' | translate }}</a>
              
              <button class="dropdown-item logout-btn" (click)="logout()">{{ 'NAV.SIGNOUT' | translate }}</button>
            </div>
          </div>
            
          <button class="icon-btn cart-btn" (click)="cartOpen.set(true)" title="Cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            <span class="cart-count" *ngIf="cart.totalItems() > 0">{{ cart.totalItems() }}</span>
          </button>
        </div>
      </div>
    </nav>
    <app-cart-drawer [isOpen]="cartOpen()" (closed)="cartOpen.set(false)" />
  `,
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit {
  auth = inject(AuthService);
  cart = inject(CartService);
  router = inject(Router); 

  isScrolled = signal(false);
  cartOpen   = signal(false);
  searchOpen = signal(false);
  profileOpen = signal(false); 
  searchQuery = '';

  @HostListener('window:scroll')
  onScroll() { this.isScrolled.set(window.scrollY > 20); }

  ngOnInit() { this.onScroll(); }

  logout() {
    this.auth.logout();          
    this.profileOpen.set(false); 
    this.router.navigate(['/login']); 
  }
}