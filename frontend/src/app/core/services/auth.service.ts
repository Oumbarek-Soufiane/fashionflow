import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse, LoginRequest, RegisterRequest, User, UserRole,
} from '../models';
import { SocialAuthService } from '@abacritt/angularx-social-login';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly API = `${environment.apiUrl}/auth`;

  // ── Signals ───────────────────────────────────────────────
  readonly currentUser = signal<User | null>(this.loadUserFromStorage());
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly role = computed<UserRole>(() => this.currentUser()?.role ?? 'GUEST');
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly isUser = computed(() => this.role() === 'USER' || this.role() === 'ADMIN');

  // ── Auth Actions ──────────────────────────────────────────
  login(request: LoginRequest) {
    return this.http.post<AuthResponse>(`${this.API}/login`, request).pipe(
      tap(response => this.handleAuthSuccess(response)),
      catchError(err => throwError(() => err))
    );
  }

  register(request: RegisterRequest) {
    return this.http.post<AuthResponse>(`${this.API}/register`, request).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  loginWithGoogle(idToken: string) {
    return this.http.post<AuthResponse>('http://localhost:8080/api/auth/google', { idToken }).pipe(
      tap((response) => {
        // This perfectly saves the tokens, the user object, AND updates the signal!
        this.handleAuthSuccess(response); 
      })
    );
  }

  private socialAuthService = inject(SocialAuthService);
logout() {
    // 1. Clear everything locally (Storage AND the Signal)
    this.clearSession();

    // 2. Clear Google session
    this.socialAuthService.signOut()
      .then(() => {
        this.completeLogout();
      })
      .catch((err) => {
        // If user wasn't a Google user, we still redirect.
        this.completeLogout();
      });
  }

  private completeLogout() {
    // Because this.currentUser is now null, the guestGuard will allow this redirect!
    this.router.navigate(['/login']).then(() => {
      // Clears memory to prevent ghost data
      window.location.reload(); 
    });
  }

  refreshAccessToken() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) return throwError(() => new Error('No refresh token'));
    return this.http.post<AuthResponse>(`${this.API}/refresh`, { refreshToken }).pipe(
      tap(response => {
        localStorage.setItem('accessToken', response.accessToken);
        localStorage.setItem('refreshToken', response.refreshToken);
      })
    );
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  // ── Private Helpers ───────────────────────────────────────
  private handleAuthSuccess(response: AuthResponse) {
    localStorage.setItem('accessToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    localStorage.setItem('user', JSON.stringify(response.user));
    this.currentUser.set(response.user);
  }

  private clearSession() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    this.currentUser.set(null);
  }

  private loadUserFromStorage(): User | null {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
