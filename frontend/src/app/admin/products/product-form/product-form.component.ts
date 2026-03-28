import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface UploadedImage {
  file?: File;
  previewUrl: string;
  name: string;
  size?: number;
  uploaded: boolean;
  uploading?: boolean;
}

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule],
  template: `
    <div class="product-form-page">
      <div class="form-page-header">
        <a routerLink="/admin/products" class="back-link">{{ 'ADMIN_PRODUCT_FORM.BACK' | translate }}</a>
        <div>
          <p class="page-eyebrow">{{ (isEdit() ? 'ADMIN_PRODUCT_FORM.EDIT_EYEBROW' : 'ADMIN_PRODUCT_FORM.NEW_EYEBROW') | translate }}</p>
          <h1 class="page-title">{{ (isEdit() ? 'ADMIN_PRODUCT_FORM.EDIT_TITLE' : 'ADMIN_PRODUCT_FORM.NEW_TITLE') | translate }}</h1>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="product-form">
        <div class="form-layout">
          <div class="form-main">

            <div class="form-card">
              <h3 class="card-title">{{ 'ADMIN_PRODUCT_FORM.BASIC_INFO' | translate }}</h3>
              <div class="field">
                <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.NAME' | translate }}</label>
                <input type="text" formControlName="name" class="field-input" [placeholder]="'ADMIN_PRODUCT_FORM.NAME_PH' | translate" />
                <span class="field-error" *ngIf="f['name'].invalid && f['name'].touched">{{ 'ADMIN_PRODUCT_FORM.NAME_REQ' | translate }}</span>
              </div>
              <div class="field">
                <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.DESC' | translate }}</label>
                <textarea formControlName="description" class="field-textarea" rows="4" [placeholder]="'ADMIN_PRODUCT_FORM.DESC_PH' | translate"></textarea>
              </div>
              <div class="field-row">
                <div class="field">
                  <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.PRICE' | translate }}</label>
                  <div class="input-with-prefix">
                    <span class="input-prefix">$</span>
                    <input type="number" formControlName="price" class="field-input with-prefix" placeholder="0.00" step="0.01" min="0" />
                  </div>
                </div>
                <div class="field">
                  <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.ORIGINAL_PRICE' | translate }}</label>
                  <div class="input-with-prefix">
                    <span class="input-prefix">$</span>
                    <input type="number" formControlName="originalPrice" class="field-input with-prefix" placeholder="0.00" step="0.01" min="0" />
                  </div>
                </div>
              </div>
            </div>

            <div class="form-card">
              <h3 class="card-title">{{ 'ADMIN_PRODUCT_FORM.IMAGES_TITLE' | translate }}</h3>
              <p class="card-hint">{{ 'ADMIN_PRODUCT_FORM.IMAGES_HINT' | translate }}</p>

              <div class="drop-zone"
                [class.drag-over]="isDragOver()"
                [class.has-files]="uploadedImages().length > 0"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
                (click)="fileInput.click()">
                <input #fileInput type="file" multiple accept="image/*"
                  (change)="onFileSelect($event)" class="hidden-input" />

                <div class="drop-zone-content" *ngIf="uploadedImages().length === 0">
                  <div class="drop-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                  </div>
                  <p class="drop-text">{{ 'ADMIN_PRODUCT_FORM.DROP_TEXT_1' | translate }} <span>{{ 'ADMIN_PRODUCT_FORM.DROP_TEXT_2' | translate }}</span></p>
                  <p class="drop-hint">{{ 'ADMIN_PRODUCT_FORM.DROP_HINT' | translate }}</p>
                </div>

                <div class="drop-zone-add" *ngIf="uploadedImages().length > 0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  <span>{{ 'ADMIN_PRODUCT_FORM.ADD_MORE' | translate }}</span>
                </div>
              </div>

              <div class="image-preview-grid" *ngIf="uploadedImages().length > 0">
                <div class="image-preview-item" *ngFor="let img of uploadedImages(); let i = index" [class.main-image]="i === 0">
                  <div class="preview-image-wrap">
                    <img [src]="img.previewUrl" [alt]="img.name" />
                    <div class="uploading-overlay" *ngIf="img.uploading">
                      <span class="spinner-sm"></span>
                    </div>
                    <div class="preview-overlay" *ngIf="!img.uploading">
                      <button type="button" class="preview-action" (click)="removeImage(i); $event.stopPropagation()">✕</button>
                      <button type="button" class="preview-action star" (click)="setMainImage(i); $event.stopPropagation()" *ngIf="i !== 0">★</button>
                    </div>
                    <span class="uploaded-check" *ngIf="img.uploaded && !img.uploading">✓</span>
                  </div>
                  <div class="preview-info">
                    <span class="main-badge" *ngIf="i === 0">{{ 'ADMIN_PRODUCT_FORM.MAIN_BADGE' | translate }}</span>
                    <p class="img-name">{{ img.name }}</p>
                    <p class="img-size" *ngIf="img.size" dir="ltr">{{ formatSize(img.size) }}</p>
                    <p class="img-status-ok" *ngIf="img.uploaded">{{ 'ADMIN_PRODUCT_FORM.STATUS_UPLOADED' | translate }}</p>
                    <p class="img-status-pending" *ngIf="!img.uploaded && !img.uploading">{{ 'ADMIN_PRODUCT_FORM.STATUS_PENDING' | translate }}</p>
                  </div>
                </div>
              </div>

              <div class="url-divider"><span>{{ 'ADMIN_PRODUCT_FORM.OR_PASTE' | translate }}</span></div>
              <textarea formControlName="imageUrlsRaw" class="field-textarea url-input" rows="3"
                placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg"
                (blur)="syncUrlImages()"></textarea>
            </div>
          </div>

          <aside class="form-sidebar">
            <div class="form-card">
              <h3 class="card-title">{{ 'ADMIN_PRODUCT_FORM.STATUS_TITLE' | translate }}</h3>
              <div class="success-msg" *ngIf="successMsg()">✓ {{ successMsg() }}</div>
              <div class="error-msg" *ngIf="errorMsg()">⚠ {{ errorMsg() }}</div>

              <div class="upload-progress" *ngIf="uploadProgress() > 0 && uploadProgress() < 100">
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="uploadProgress()"></div>
                </div>
                <span class="progress-label" dir="ltr">{{ 'ADMIN_PRODUCT_FORM.UPLOADING' | translate:{pct: uploadProgress()} }}</span>
              </div>

              <button class="btn-publish" type="submit" [disabled]="loading() || form.invalid">
                <span class="spinner-sm" *ngIf="loading()"></span>
                {{ loading() ? ('ADMIN_PRODUCT_FORM.BTN_SAVING' | translate) : (isEdit() ? ('ADMIN_PRODUCT_FORM.BTN_UPDATE' | translate) : ('ADMIN_PRODUCT_FORM.BTN_PUBLISH' | translate)) }}
              </button>
              <a routerLink="/admin/products" class="btn-cancel">{{ 'ADMIN_PRODUCT_FORM.BTN_CANCEL' | translate }}</a>
            </div>

            <div class="form-card">
              <h3 class="card-title">{{ 'ADMIN_PRODUCT_FORM.INVENTORY' | translate }}</h3>
              
              <div class="field">
                <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.CATEGORY' | translate }}</label>
                <select formControlName="categoryId" class="field-input field-select">
                  <option value="">{{ 'ADMIN_PRODUCT_FORM.CAT_SELECT' | translate }}</option>
                  <option *ngFor="let c of categories()" [value]="c.id">{{ c.name }}</option>
                </select>
              </div>

              <div class="field">
                <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.STOCK' | translate }}</label>
                <input type="number" formControlName="stockQuantity" class="field-input" placeholder="0" min="0" />
              </div>
              <div class="field">
                <label class="field-label">{{ 'ADMIN_PRODUCT_FORM.SIZES' | translate }}</label>
                <div class="size-grid" dir="ltr"> <button type="button" *ngFor="let s of allSizes"
                    class="size-toggle-btn" [class.active]="selectedSizes().includes(s)"
                    (click)="toggleSize(s)">{{ s }}</button>
                </div>
              </div>
            </div>

            <div class="form-card">
              <h3 class="card-title">{{ 'ADMIN_PRODUCT_FORM.LABELS' | translate }}</h3>
              <div class="toggle-row">
                <div class="toggle-info">
                  <p class="toggle-label">{{ 'ADMIN_PRODUCT_FORM.NEW_ARR' | translate }}</p>
                  <p class="toggle-desc">{{ 'ADMIN_PRODUCT_FORM.NEW_DESC' | translate }}</p>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" formControlName="isNew" />
                  <span class="toggle-track"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div class="toggle-info">
                  <p class="toggle-label">{{ 'ADMIN_PRODUCT_FORM.ON_SALE' | translate }}</p>
                  <p class="toggle-desc">{{ 'ADMIN_PRODUCT_FORM.SALE_DESC' | translate }}</p>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" formControlName="isSale" />
                  <span class="toggle-track"></span>
                </label>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  `,
  styleUrls: ['./product-form.component.scss'],
})
export class ProductFormComponent implements OnInit {
  private fb    = inject(FormBuilder);
  private http  = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private translate = inject(TranslateService);

  isEdit         = signal(false);
  loading        = signal(false);
  successMsg     = signal('');
  errorMsg       = signal('');
  selectedSizes  = signal<string[]>([]);
  uploadedImages = signal<UploadedImage[]>([]);
  isDragOver     = signal(false);
  uploadProgress = signal(0);

  // CHANGED: Fetch dynamically from the database using a signal
  categories = signal<any[]>([]);
  readonly allSizes   = ['XS','S','M','L','XL','XXL'];

  form = this.fb.group({
    name:          ['', Validators.required],
    description:   [''],
    price:         [null as number | null, [Validators.required, Validators.min(0)]],
    originalPrice: [null as number | null],
    stockQuantity: [0],
    categoryId:    ['', Validators.required], // CHANGED: renamed from 'category' to 'categoryId'
    isNew:         [false],
    isSale:        [false],
    imageUrlsRaw:  [''],
  });

  get f() { return this.form.controls; }

  ngOnInit() {
    // 1. Fetch the categories from your backend
    this.http.get<any[]>('http://localhost:8080/api/categories').subscribe({
      next: (data) => this.categories.set(data),
      error: (err) => console.error('Failed to load categories', err)
    });

    const id = this.route.snapshot.paramMap.get('id');
    
    if (id && id !== 'new') {
      this.isEdit.set(true);
      this.loading.set(true);

      this.http.get<any>(`http://localhost:8080/api/products/${id}`).subscribe({
        next: (p) => {
          this.form.patchValue({
            name: p.name,
            description: p.description,
            price: p.price,
            originalPrice: p.originalPrice,
            stockQuantity: p.stockQuantity,
            categoryId: p.category?.id, // Extract the ID from the category object
            isNew: p.isNew,
            isSale: p.isSale,
            imageUrlsRaw: p.imageUrls?.join('\n') || ''
          });

          this.selectedSizes.set(p.sizes || []);

          if (p.imageUrls?.length) {
            this.uploadedImages.set(
              p.imageUrls.map((url: string) => ({
                previewUrl: url,
                name: url.split('/').pop() || 'image',
                uploaded: true,
                uploading: false
              }))
            );
          }

          this.loading.set(false);
        },
        error: (err) => {
          console.error("Failed to load product for editing:", err);
          this.errorMsg.set(this.translate.instant('ADMIN_PRODUCT_FORM.ERR_LOAD'));
          this.loading.set(false);
        }
      });
    }
  }

  // ── Drag & Drop ─────────────────────────────────────────
  onDragOver(e: DragEvent) { e.preventDefault(); this.isDragOver.set(true); }
  onDragLeave(e: DragEvent) { e.preventDefault(); this.isDragOver.set(false); }
  onDrop(e: DragEvent) {
    e.preventDefault(); this.isDragOver.set(false);
    const files = Array.from(e.dataTransfer?.files || []);
    this.processFiles(files);
  }
  onFileSelect(e: Event) {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    this.processFiles(files);
    (e.target as HTMLInputElement).value = '';
  }

  private processFiles(files: File[]) {
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        this.uploadedImages.update(imgs => [...imgs, {
          file, previewUrl: ev.target?.result as string,
          name: file.name, size: file.size, uploaded: false,
        }]);
      };
      reader.readAsDataURL(file);
    });
  }

  removeImage(i: number)  { this.uploadedImages.update(imgs => imgs.filter((_, idx) => idx !== i)); }
  setMainImage(i: number) {
    this.uploadedImages.update(imgs => {
      const arr = [...imgs]; const [item] = arr.splice(i, 1); return [item, ...arr];
    });
  }

  syncUrlImages() {
    const urls = (this.form.value.imageUrlsRaw || '').split('\n').map((u: string) => u.trim()).filter(Boolean);
    if (!urls.length) return;
    this.uploadedImages.set(urls.map((url: string) => ({
      previewUrl: url, name: url.split('/').pop() || 'image', uploaded: true,
    })));
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  toggleSize(size: string) {
    this.selectedSizes.update(s => s.includes(size) ? s.filter(x => x !== size) : [...s, size]);
  }

  // ── Submit ───────────────────────────────────────────────
  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.errorMsg.set('');

    const filesToUpload = this.uploadedImages().filter(img => !img.uploaded && img.file);

    if (filesToUpload.length > 0) {
      const formData = new FormData();
      filesToUpload.forEach(img => formData.append('files', img.file!));

      this.http.post<{ urls: string[] }>('http://localhost:8080/api/upload/images', formData).subscribe({
        next: result => {
          let uploadIdx = 0;
          this.uploadedImages.update(imgs => imgs.map(img => {
            if (!img.uploaded && img.file) {
              const url = result.urls[uploadIdx++];
              return url ? { ...img, previewUrl: url, uploaded: true, file: undefined } : img;
            }
            return img;
          }));
          this.saveProduct();
        },
        error: err => {
          this.loading.set(false);
          this.errorMsg.set(this.translate.instant('ADMIN_PRODUCT_FORM.ERR_UPLOAD') + (err.error?.message || 'Try again')); 
        },
      });
    } else {
      this.saveProduct();
    }
  }

  private saveProduct() {
    const imageUrls = this.uploadedImages().filter(img => img.uploaded).map(img => img.previewUrl);
    
    // The form now cleanly submits the 'categoryId' instead of 'category'
    const data = { ...this.form.value, sizes: this.selectedSizes(), imageUrls };
    const id = this.route.snapshot.paramMap.get('id');
    const req = id
      ? this.http.put(`http://localhost:8080/api/products/${id}`, data)
      : this.http.post('http://localhost:8080/api/products', data);

    req.subscribe({
      next: () => {
        this.loading.set(false);
        this.successMsg.set(id ? this.translate.instant('ADMIN_PRODUCT_FORM.SUC_UPDATE') : this.translate.instant('ADMIN_PRODUCT_FORM.SUC_PUBLISH'));
        setTimeout(() => this.router.navigate(['/admin/products']), 1200);
      },
      error: err => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.message || this.translate.instant('ADMIN_PRODUCT_FORM.ERR_SAVE'));
      },
    });
  }
}