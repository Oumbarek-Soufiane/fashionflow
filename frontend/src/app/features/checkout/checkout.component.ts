import {
  Component, OnInit, OnDestroy, inject, signal,
  AfterViewChecked, ChangeDetectorRef,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core'; // <-- 1. IMPORTS
import { CartService } from '../../core/services/cart.service';
import { PaymentService, OrderService } from '../../core/services/services';
import { ShippingAddress } from '../../core/models';
import { environment } from '../../../environments/environment';

declare const Stripe: any;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule], // <-- 2. ADDED
  template: `
    <main class="checkout-page">
      <div class="checkout-header">
        <a routerLink="/" class="checkout-logo"></a>
        <div class="checkout-steps">
          <span class="step" [class.active]="step() >= 1" [class.done]="step() > 1">
            <span class="step-num">{{ step() > 1 ? '✓' : '1' }}</span> {{ 'CHECKOUT.STEPS.SHIPPING' | translate }}
          </span>
          <span class="step-line"></span>
          <span class="step" [class.active]="step() >= 2" [class.done]="step() > 2">
            <span class="step-num">{{ step() > 2 ? '✓' : '2' }}</span> {{ 'CHECKOUT.STEPS.PAYMENT' | translate }}
          </span>
          <span class="step-line"></span>
          <span class="step" [class.active]="step() >= 3">
            <span class="step-num">3</span> {{ 'CHECKOUT.STEPS.CONFIRMATION' | translate }}
          </span>
        </div>
      </div>

      <div class="checkout-body">
        <div class="checkout-main">

          <section class="checkout-section" *ngIf="step() === 1">
            <h2 class="section-title">{{ 'CHECKOUT.SHIPPING.TITLE' | translate }}</h2>
            <form [formGroup]="shippingForm" (ngSubmit)="goToPayment()" class="checkout-form">
              <div class="field">
                <label class="field-label">{{ 'CHECKOUT.SHIPPING.FULL_NAME' | translate }}</label>
                <input type="text" formControlName="fullName" class="field-input" placeholder="Jane Doe" />
              </div>
              <div class="field">
                <label class="field-label">{{ 'CHECKOUT.SHIPPING.STREET' | translate }}</label>
                <input type="text" formControlName="street" class="field-input" placeholder="123 Fashion Street" />
              </div>
              <div class="field-row">
                <div class="field">
                  <label class="field-label">{{ 'CHECKOUT.SHIPPING.CITY' | translate }}</label>
                  <input type="text" formControlName="city" class="field-input" placeholder="New York" />
                </div>
                <div class="field">
                  <label class="field-label">{{ 'CHECKOUT.SHIPPING.STATE' | translate }}</label>
                  <input type="text" formControlName="state" class="field-input" placeholder="NY" />
                </div>
              </div>
              <div class="field-row">
                <div class="field">
                  <label class="field-label">{{ 'CHECKOUT.SHIPPING.ZIP' | translate }}</label>
                  <input type="text" formControlName="zipCode" class="field-input" placeholder="10001" />
                </div>
                <div class="field">
                  <label class="field-label">{{ 'CHECKOUT.SHIPPING.COUNTRY' | translate }}</label>
                  <input type="text" formControlName="country" class="field-input" placeholder="US" />
                </div>
              </div>
              <button class="btn-checkout-action" type="submit" [disabled]="shippingForm.invalid">
                {{ 'CHECKOUT.SHIPPING.CONTINUE' | translate }} <span class="rtl-flip">→</span>
              </button>
            </form>
          </section>

          <section class="checkout-section" *ngIf="step() === 2">
            <h2 class="section-title">{{ 'CHECKOUT.PAYMENT.TITLE' | translate }}</h2>
            <div class="secure-badge">{{ 'CHECKOUT.PAYMENT.SECURE_BADGE' | translate }}</div>

            <div class="stripe-loading-wrap" *ngIf="stripeLoading()">
              <span class="spinner-stripe"></span>
              <span>{{ 'CHECKOUT.PAYMENT.INIT' | translate }}</span>
            </div>

            <div class="stripe-error-banner" *ngIf="paymentError()">⚠ {{ paymentError() }}</div>

            <div id="stripe-payment-element" class="stripe-element-host" [class.hidden]="stripeLoading()"></div>
            <div id="card-element" class="stripe-element-host card-host" [class.hidden]="!useCardElement() || stripeLoading()"></div>

            <button class="btn-pay" (click)="confirmPayment()" [disabled]="processingPayment() || stripeLoading()">
              <span class="spinner-sm" *ngIf="processingPayment()"></span>
              {{ processingPayment() ? (loadingText() | translate) : ('CHECKOUT.PAYMENT.PAY_BTN' | translate:{total: (grandTotal() | currency)}) }}
              <span class="rtl-flip" *ngIf="!processingPayment()">→</span>
            </button>

            <button class="btn-back-step" (click)="step.set(1)">{{ 'CHECKOUT.PAYMENT.BACK_BTN' | translate }}</button>
          </section>

          <section class="checkout-section confirmation" *ngIf="step() === 3">
            <div class="confirm-check">✓</div>
            <h2 class="section-title">{{ 'CHECKOUT.CONFIRMATION.TITLE' | translate }}</h2>
            <p class="confirm-msg">{{ 'CHECKOUT.CONFIRMATION.MSG' | translate }}</p>
            <p class="confirm-order-id" *ngIf="confirmedOrderId()" dir="ltr">
              {{ 'CHECKOUT.CONFIRMATION.REF' | translate }} <strong dir="ltr">#{{ confirmedOrderId().slice(0,8).toUpperCase() }}</strong>
            </p>
            <div class="confirm-actions">
              <a routerLink="/orders" class="btn-checkout-action">{{ 'CHECKOUT.CONFIRMATION.VIEW_ORDERS' | translate }}</a>
              <a routerLink="/catalog" class="btn-outline-action">{{ 'CHECKOUT.CONFIRMATION.CONTINUE' | translate }}</a>
            </div>
          </section>

        </div>

        <aside class="order-summary">
          <h3 class="summary-heading">{{ 'CHECKOUT.SUMMARY.TITLE' | translate }}</h3>
          <div class="summary-items">
            <div class="summary-item" *ngFor="let item of cart.items()">
              <div class="summary-img-wrap">
                <img [src]="item.product.imageUrls[0] || 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=200&q=80'"
                  [alt]="item.product.name" />
                <span class="qty-badge">{{ item.quantity }}</span>
              </div>
              <div class="summary-item-info">
                <p class="summary-name">{{ item.product.name }}</p>
                <p class="summary-meta">{{ 'CART.SIZE' | translate }}: {{ item.selectedSize }}</p>
              </div>
              <span class="summary-price">{{ item.product.price * item.quantity | currency }}</span>
            </div>
          </div>
          <div class="summary-totals">
            <div class="total-row">
              <span>{{ 'CHECKOUT.SUMMARY.SUBTOTAL' | translate }}</span>
              <span>{{ cart.subtotal() | currency }}</span>
            </div>
            <div class="total-row">
              <span>{{ 'CHECKOUT.SUMMARY.SHIPPING' | translate }}</span>
              <span [class.free-ship]="cart.subtotal() >= 100">
                {{ cart.subtotal() >= 100 ? ('CHECKOUT.SUMMARY.FREE' | translate) : '$8.00' }}
              </span>
            </div>
            <div class="total-row grand-total">
              <span>{{ 'CHECKOUT.SUMMARY.TOTAL' | translate }}</span>
              <span>{{ grandTotal() | currency }}</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  `,
  styleUrls: ['./checkout.component.scss'],
})
export class CheckoutComponent implements OnInit, OnDestroy, AfterViewChecked {
  private fb         = inject(FormBuilder);
  private router     = inject(Router);
  private cdr        = inject(ChangeDetectorRef);
  private translate  = inject(TranslateService); // <-- Inject TranslateService!
  cart               = inject(CartService);
  private paymentSvc = inject(PaymentService);
  private orderSvc   = inject(OrderService);

  step              = signal(1);
  processingPayment = signal(false);
  paymentError      = signal('');
  confirmedOrderId  = signal('');
  stripeLoading     = signal(false);
  useCardElement    = signal(false);
  
  // Set the default to our new translation key
  loadingText       = signal('CHECKOUT.PAYMENT.STATUS_PROCESSING');
  
  private stripe: any         = null;
  private elements: any       = null;
  private paymentElement: any = null;
  private cardElement: any    = null;
  private clientSecret        = '';
  private stripeInitialized   = false;
  private mountAttempted      = false;

  grandTotal() {
    const sub = this.cart.subtotal();
    return sub + (sub >= 100 ? 0 : 8);
  }

  shippingForm = this.fb.group({
    fullName: ['', Validators.required],
    street:   ['', Validators.required],
    city:     ['', Validators.required],
    state:    ['NY'],
    zipCode:  ['', Validators.required],
    country:  ['US'],
  });

  ngOnInit() {
    if (this.cart.items().length === 0) this.router.navigate(['/catalog']);
  }

  ngAfterViewChecked() {
    if (this.step() === 2 && !this.mountAttempted && !this.stripeInitialized) {
      const el = document.getElementById('stripe-payment-element');
      if (el) {
        this.mountAttempted = true;
        this.initStripe();
      }
    }
  }

  goToPayment() {
    if (this.shippingForm.invalid) return;
    this.mountAttempted = false;
    this.stripeInitialized = false;
    this.step.set(2);
  }

  private async initStripe() {
    this.stripeLoading.set(true);
    this.paymentError.set('');

    const stripeKey = environment.stripePublicKey;

    if (!stripeKey || stripeKey.includes('placeholder') || stripeKey.includes('your_key')) {
      this.paymentError.set('Stripe not configured. Add your publishable key to environment.ts');
      this.stripeLoading.set(false);
      return;
    }

    try {
      this.stripe = Stripe(stripeKey);
    } catch (e) {
      this.paymentError.set('Stripe.js failed to load. Check your index.html has the Stripe script.');
      this.stripeLoading.set(false);
      return;
    }

    this.paymentSvc.createPaymentIntent(Math.round(this.grandTotal() * 100)).subscribe({
      next: (intent) => {
        this.clientSecret = intent.clientSecret;

        try {
         this.elements = this.stripe.elements({
  clientSecret: this.clientSecret,
  appearance: {
    theme: 'night', // Switch to Stripe's built-in dark theme
    variables: { 
      colorPrimary: '#FFEA00', // 🔥 Yellow accents (checkboxes, icons)
      colorBackground: '#111111', // Dark grey surface
      colorText: '#ffffff', // White text
      colorDanger: '#d40000', // Your custom red for errors
      borderRadius: '0px', // Keeping your brutalist sharp edges!
      colorTextSecondary: '#888888',
      colorTextPlaceholder: '#555555',
      fontFamily: 'Barlow, sans-serif'
    },
    rules: {
      '.Input': { 
        border: '1px solid #333333', // Dark borders
        boxShadow: 'none',
        backgroundColor: '#111111'
      },
      '.Input:focus': {
        border: '2px solid #FFEA00' // 🔥 Yellow border when typing
      },
      '.Label': { 
        fontWeight: '700', 
        textTransform: 'uppercase', 
        letterSpacing: '0.08em', 
        fontSize: '11px',
        color: '#ffffff'
      },
      // Styling the Payment Method buttons at the top (Cards, CashApp, etc.)
      '.Tab': {
        border: '1px solid #333333',
        backgroundColor: '#111111',
        color: '#ffffff',
        boxShadow: 'none'
      },
      '.Tab:hover': {
        color: '#FFEA00'
      },
      '.Tab--selected': {
        borderColor: '#FFEA00',
        backgroundColor: '#FFEA00', // Active tab turns solid yellow
        color: '#000000'
      }
    },
  },
});

          this.paymentElement = this.elements.create('payment');
          this.paymentElement.mount('#stripe-payment-element');
          this.stripeInitialized = true;
          this.stripeLoading.set(false);

        } catch (e) {
          console.warn('Payment Element failed, using Card Element fallback:', e);
          this.mountCardFallback();
        }
      },
      error: (err) => {
        this.stripeLoading.set(false);
        // Translate backend errors!
        if (err.status === 403) {
          this.paymentError.set(this.translate.instant('CHECKOUT.PAYMENT.ERR_LOGGED_IN'));
        } else if (err.status === 0) {
          this.paymentError.set(this.translate.instant('CHECKOUT.PAYMENT.ERR_SERVER'));
        } else {
          this.paymentError.set(
            this.translate.instant('CHECKOUT.PAYMENT.ERR_GENERIC') + (err.error?.message || 'Check your Stripe secret key')
          );
        }
      },
    });
  }

  private mountCardFallback() {
    this.useCardElement.set(true);
    setTimeout(() => {
      this.elements  = this.stripe.elements();
      this.cardElement = this.elements.create('card', {
        style: {
          base: {
            color: '#000000', fontFamily: 'Barlow, sans-serif', fontSize: '16px', '::placeholder': { color: '#aaaaaa' },
          },
          invalid: { color: '#d40000' },
        },
      });
      const el = document.getElementById('card-element');
      if (el) {
        this.cardElement.mount(el);
        this.stripeInitialized = true;
        this.stripeLoading.set(false);
      }
    }, 100);
  }

  async confirmPayment() {
    if (!this.stripe) return;
    this.processingPayment.set(true);
    this.paymentError.set('');
    
    // Set the translation KEY, the template pipe will handle the translation!
    this.loadingText.set('CHECKOUT.PAYMENT.STATUS_AUTH'); 

    let result: any;

    if (this.paymentElement) {
      result = await this.stripe.confirmPayment({
        elements: this.elements,
        confirmParams: { return_url: window.location.href },
        redirect: 'if_required',
      });
    } else if (this.cardElement) {
      result = await this.stripe.confirmCardPayment(this.clientSecret, {
        payment_method: {
          card: this.cardElement,
          billing_details: { name: this.shippingForm.value.fullName || '' },
        },
      });
    }

    if (result?.error) {
      this.paymentError.set(result.error.message);
      this.processingPayment.set(false);
      return;
    }

    const status = result?.paymentIntent?.status;
    if (status === 'succeeded' || status === 'requires_capture') {
      
      this.loadingText.set('CHECKOUT.PAYMENT.STATUS_SECURE'); 

      this.orderSvc.createOrder({
        items: this.cart.items().map(i => ({
          productId: i.product.id, size: i.selectedSize, quantity: i.quantity,
        })),
        shippingAddress: this.shippingForm.value as ShippingAddress,
      }).subscribe({
        next: (order) => {
          this.confirmedOrderId.set(order.id);
          this.cart.clear();
          this.processingPayment.set(false);
          this.step.set(3);
        },
        error: (err) => {
          console.error("ORDER CREATION FAILED FROM BACKEND:", err);
          this.paymentError.set('Payment succeeded, but we could not save the order! Check your browser console.');
          this.processingPayment.set(false);
        },
      });
    } else {
      this.paymentError.set('Payment status: ' + status + '. Please try again.');
      this.processingPayment.set(false);
    }
  }

  ngOnDestroy() {
    this.paymentElement?.destroy();
    this.cardElement?.destroy();
    this.cdr.reattach();
  }
}