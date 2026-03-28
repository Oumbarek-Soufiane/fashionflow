import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { SocialAuthService, GoogleLoginProvider, GoogleSigninButtonModule } from '@abacritt/angularx-social-login';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, GoogleSigninButtonModule, TranslateModule],
  template: `
    <div class="adidas-auth-page">
      
      <div class="auth-column">
        <h1 class="auth-title">{{ 'LOGIN.TITLE' | translate }}</h1>
        
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          
          <div class="field">
            <div class="label-row">
              <label class="field-label">{{ 'LOGIN.EMAIL_LABEL' | translate }} <span class="required">*</span></label>
            </div>
            <div class="input-wrap">
              <input type="email" formControlName="email" class="field-input" 
                     [class.error]="f['email'].invalid && f['email'].touched" />
              <button *ngIf="f['email'].invalid && f['email'].touched" class="error-icon-btn" type="button">✕</button>
            </div>
            <span class="field-error" *ngIf="f['email'].invalid && f['email'].touched">{{ 'LOGIN.EMAIL_ERR' | translate }}</span>
          </div>

          <div class="field">
            <div class="label-row">
              <label class="field-label">{{ 'LOGIN.PWD_LABEL' | translate }} <span class="required">*</span></label>
            </div>
            <div class="input-wrap">
              <input [type]="showPass() ? 'text' : 'password'" formControlName="password" 
                     class="field-input" [class.error]="f['password'].invalid && f['password'].touched" />
              <button type="button" class="toggle-pass" (click)="togglePass()">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
                <span>{{ (showPass() ? 'LOGIN.HIDE' : 'LOGIN.SHOW') | translate }}</span>
              </button>
            </div>
          </div>

          <div class="form-error-banner" *ngIf="errorMsg()">{{ errorMsg() }}</div>

          <div class="button-container">
             <button class="btn-adidas" type="submit" [disabled]="loading()">
              <span>{{ (loading() ? 'LOGIN.BTN_LOADING' : 'LOGIN.BTN_SUBMIT') | translate }}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
              <span class="or">{{ 'LOGIN.OR' | translate }}</span>
          
            <div class="google-btn-wrapper">
              <asl-google-signin-button 
                type="standard" 
                size="large" 
                theme="outline" 
                text="signin_with" 
                shape="rectangular">
              </asl-google-signin-button>
            </div>
          </div>

        </form>
      </div>

      <div class="auth-column promo-column">
        <h1 class="auth-title">{{ 'LOGIN.PROMO_TITLE' | translate }}</h1>
        
        <p class="promo-desc">{{ 'LOGIN.PROMO_DESC1' | translate }}</p>

        <ul class="perks-list">
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'LOGIN.PERK1' | translate }}
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'LOGIN.PERK2' | translate }}
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'LOGIN.PERK3' | translate }}
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'LOGIN.PERK4' | translate }}
          </li>
        </ul>

        <p class="promo-desc" [innerHTML]="'LOGIN.PROMO_DESC2' | translate"></p>

        <div class="button-container">
          <button routerLink="/register" class="btn-adidas">
            <span>{{ 'LOGIN.BTN_REGISTER' | translate }}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>

      </div>
    </div>
  `,
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private socialAuthService = inject(SocialAuthService);
  private translate = inject(TranslateService); // Injected to translate TS errors!

  loading = signal(false);
  errorMsg = signal('');
  showPass = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  get f() { return this.form.controls; }

  ngOnInit() {
    this.socialAuthService.authState.subscribe((user) => {
      if (user) {
        this.loading.set(true);
        this.errorMsg.set('');

        this.auth.loginWithGoogle(user.idToken).subscribe({
          next: () => {
            const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
            this.router.navigateByUrl(returnUrl);
          },
          error: err => {
            this.loading.set(false);
            // Uses backend error if available, otherwise translates fallback
            this.errorMsg.set(err.error?.message || this.translate.instant('LOGIN.ERR_GOOGLE'));
          }
        });
      }
    });
  }

  togglePass() { this.showPass.update(v => !v); }

  signInWithGoogle(): void {
    this.socialAuthService.signIn(GoogleLoginProvider.PROVIDER_ID);
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.errorMsg.set('');
    this.auth.login(this.form.value as any).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: err => {
        this.loading.set(false);
        // Uses backend error if available, otherwise translates fallback
        this.errorMsg.set(err.error?.message || this.translate.instant('LOGIN.ERR_CRED'));
      },
    });
  }

  fillDemo(type: 'admin' | 'user') {
    const creds = {
      admin: { email: 'admin@fashionflow.com', password: 'Admin1234!' },
      user: { email: 'user@fashionflow.com', password: 'Admin1234!' },
    };
    this.form.patchValue(creds[type]);
  }
}