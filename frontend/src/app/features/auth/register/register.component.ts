import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core'; // <-- 1. IMPORT
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div class="adidas-auth-page">
      
      <div class="auth-column">
        <h1 class="auth-title">{{ 'REGISTER.TITLE' | translate }}</h1>
        
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          
          <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
            <div class="field" style="flex: 1; min-width: 150px;">
              <div class="label-row">
                <label class="field-label">{{ 'REGISTER.FIRST_NAME' | translate }} <span class="required">*</span></label>
              </div>
              <div class="input-wrap">
                <input type="text" formControlName="firstName" class="field-input"
                  [class.error]="f['firstName'].invalid && f['firstName'].touched" />
              </div>
            </div>

            <div class="field" style="flex: 1; min-width: 150px;">
              <div class="label-row">
                <label class="field-label">{{ 'REGISTER.LAST_NAME' | translate }} <span class="required">*</span></label>
              </div>
              <div class="input-wrap">
                <input type="text" formControlName="lastName" class="field-input"
                  [class.error]="f['lastName'].invalid && f['lastName'].touched" />
              </div>
            </div>
          </div>

          <div class="field">
            <div class="label-row">
              <label class="field-label">{{ 'REGISTER.EMAIL' | translate }} <span class="required">*</span></label>
            </div>
            <div class="input-wrap">
              <input type="email" formControlName="email" class="field-input"
                [class.error]="f['email'].invalid && f['email'].touched" />
            </div>
          </div>

          <div class="field">
            <div class="label-row">
              <label class="field-label">{{ 'REGISTER.PASSWORD' | translate }} <span class="required">*</span></label>
            </div>
            <div class="input-wrap">
              <input [type]="showPass() ? 'text' : 'password'" formControlName="password" class="field-input"
                [class.error]="f['password'].invalid && f['password'].touched" />
              <button type="button" class="toggle-pass" (click)="togglePass()">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
                </svg>
                <span>{{ (showPass() ? 'REGISTER.HIDE' : 'REGISTER.SHOW') | translate }}</span>
              </button>
            </div>
            <span class="field-error" *ngIf="f['password'].errors?.['minlength'] && f['password'].touched">
              {{ 'REGISTER.ERR_MIN_LENGTH' | translate }}
            </span>
          </div>

          <div class="field">
            <div class="label-row">
              <label class="field-label">{{ 'REGISTER.CONFIRM_PASSWORD' | translate }} <span class="required">*</span></label>
            </div>
            <div class="input-wrap">
              <input [type]="showConfirmPass() ? 'text' : 'password'" formControlName="confirmPassword" class="field-input"
                [class.error]="form.errors?.['passwordMismatch'] && f['confirmPassword'].touched" />
              <button type="button" class="toggle-pass" (click)="toggleConfirmPass()">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
                </svg>
                <span>{{ (showConfirmPass() ? 'REGISTER.HIDE' : 'REGISTER.SHOW') | translate }}</span>
              </button>
            </div>
            <span class="field-error" *ngIf="form.errors?.['passwordMismatch'] && f['confirmPassword'].touched">
              {{ 'REGISTER.ERR_MISMATCH' | translate }}
            </span>
          </div>

        

          <div class="form-error-banner" *ngIf="errorMsg()">{{ errorMsg() }}</div>

          <div class="button-container">
            <button class="btn-adidas" type="submit" [disabled]="loading() || form.invalid">
              <span>{{ (loading() ? 'REGISTER.BTN_LOADING' : 'REGISTER.BTN_SUBMIT') | translate }}</span>
              <svg class="rtl-flip" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </div>
        </form>
      </div>

      <div class="auth-column promo-column">
        <h1 class="auth-title">{{ 'REGISTER.PROMO_TITLE' | translate }}</h1>
        
        <p class="promo-desc">
          {{ 'REGISTER.PROMO_DESC' | translate }}
        </p>

        <ul class="perks-list">
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'REGISTER.PERK1' | translate }}
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'REGISTER.PERK2' | translate }}
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {{ 'REGISTER.PERK3' | translate }}
          </li>
        </ul>

        <div class="button-container">
          <button routerLink="/login" class="btn-adidas" style="background: white; color: black;">
            <span>{{ 'REGISTER.BTN_LOGIN' | translate }}</span>
            <svg class="rtl-flip" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>

      </div>
    </div>
  `,
  styleUrls: ['../login/login.component.scss'],
})
export class RegisterComponent {
  private fb     = inject(FormBuilder);
  private auth   = inject(AuthService);
  private router = inject(Router);
  private translate = inject(TranslateService); // <-- 3. INJECT SERVICE

  loading  = signal(false);
  errorMsg = signal('');
  
  showPass = signal(false);
  showConfirmPass = signal(false);

  form = this.fb.group(
    {
      firstName:       ['', Validators.required],
      lastName:        ['', Validators.required],
      email:           ['', [Validators.required, Validators.email]],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: this.passwordsMatch }
  );

  get f() { return this.form.controls; }

  togglePass() { this.showPass.update(v => !v); }
  toggleConfirmPass() { this.showConfirmPass.update(v => !v); }

  private passwordsMatch(group: AbstractControl) {
    const pw  = group.get('password')?.value;
    const cpw = group.get('confirmPassword')?.value;
    return pw === cpw ? null : { passwordMismatch: true };
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);

    const { firstName, lastName, email, password } = this.form.value;
    this.auth.register({ firstName: firstName!, lastName: lastName!, email: email!, password: password! })
      .subscribe({
        next: () => this.router.navigate(['/']),
        error: err => {
          this.loading.set(false);
          // 4. TRANSLATE ERROR MESSAGE
          this.errorMsg.set(err.error?.message || this.translate.instant('REGISTER.ERR_GENERIC'));
        },
      });
  }
}