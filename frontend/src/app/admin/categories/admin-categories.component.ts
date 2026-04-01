import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, TranslateModule],
  template: `
    <div class="admin-products">
      <div class="page-header">
        <div>
          <p class="page-eyebrow">{{ 'ADMIN_CATEGORIES.EYEBROW' | translate | uppercase }}</p>
          <h1 class="page-title">{{ 'ADMIN_CATEGORIES.TITLE' | translate }}</h1>
        </div>
        <button (click)="toggleForm()" class="btn-adidas">
          <span>{{ (showForm() ? 'ADMIN_CATEGORIES.BTN_CLOSE' : 'ADMIN_CATEGORIES.BTN_ADD') | translate }}</span>
        </button>
      </div>

      <div class="table-controls" *ngIf="showForm()" style="flex-direction: column; gap: 15px; padding: 20px; border: 1px solid #ebedee; background: #000000ff; margin-bottom: 20px;">
      
        <div style="display: flex; gap: 15px; align-items: center; width: 100%; flex-wrap: wrap;">
          
          <input type="text" class="search-input" style="flex: 1; min-width: 200px; margin: 0;" 
                 [placeholder]="'ADMIN_CATEGORIES.NAME_PLACEHOLDER' | translate" [(ngModel)]="formModel.name" />
                 
          <input type="text" class="search-input" style="flex: 2; min-width: 250px; margin: 0;" 
                 [placeholder]="'ADMIN_CATEGORIES.DESC_PLACEHOLDER' | translate" [(ngModel)]="formModel.description" />

          <div style="display: flex; align-items: center; gap: 10px; flex: 1; min-width: 250px; background: #fff; padding: 5px; border-radius: 4px;">
            <input type="file" accept="image/*" (change)="onFileSelected($event)" style="flex: 1; color: #000;" />
            <img *ngIf="formModel.imageUrl" [src]="formModel.imageUrl" alt="Preview" style="width: 32px; height: 32px; object-fit: cover; border-radius: 4px; border: 1px solid #ccc;">
          </div>
          
          <div style="display: flex; gap: 15px; align-items: center;">
            <button class="btn-adidas" style="margin: 0; padding: 0 24px; height: 42px;" (click)="saveCategory()">
              {{ (editingId() ? 'COMMON.SAVE' : 'ADMIN_CATEGORIES.BTN_ADD') | translate }}
            </button>
            <button class="btn-cancel" style="padding: 0; cursor: pointer; border: none; background: none; text-decoration: underline; color: #767677; font-weight: bold;" (click)="toggleForm()">
              {{ 'ADMIN_PRODUCT_FORM.BTN_CANCEL' | translate }}
            </button>
          </div>
          
        </div>
      </div>

      <div class="products-table-wrap" *ngIf="!loading()">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ 'ADMIN_CATEGORIES.TH_ID' | translate }}</th>
              <th>Image</th>
              <th>{{ 'ADMIN_CATEGORIES.TH_NAME' | translate }}</th>
              <th>{{ 'ADMIN_CATEGORIES.TH_DESCRIPTION' | translate }}</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_ACTIONS' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of categories()">
              <td class="product-id" dir="ltr">#{{ c.id?.slice(0,8) }}...</td>
              <td>
                <img *ngIf="c.imageUrl" [src]="c.imageUrl" alt="{{ c.name }}" style="width: 48px; height: 48px; object-fit: cover; border-radius: 6px; background: #f4f4f4;">
                <span *ngIf="!c.imageUrl" class="text-muted" style="font-size: 12px;">No Image</span>
              </td>
              <td><p class="product-name">{{ c.name }}</p></td>
              <td><p class="text-muted">{{ c.description || '---' }}</p></td>
             
              <td>
                <div class="action-btns">
                  <button class="action-btn edit" (click)="editCategory(c)" style="margin-right: 10px; color: #000;">
                    {{ 'ADMIN_PRODUCTS.BTN_EDIT' | translate }}
                  </button>
                  <button class="action-btn delete" (click)="deleteCategory(c)">
                    {{ 'ADMIN_PRODUCTS.BTN_DELETE' | translate }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="loading" *ngIf="loading()">{{ 'ADMIN_PRODUCTS.LOADING' | translate }}</div>
    </div>
  `,
  styleUrls: ['../products/admin-products.component.scss'] 
})
export class AdminCategoriesComponent implements OnInit {
  private http = inject(HttpClient);
  private translate = inject(TranslateService);

  categories = signal<any[]>([]);
  loading = signal(true);
  showForm = signal(false);
  
  editingId = signal<string | null>(null);
  
  // 👇 Added imageUrl to the form model 👇
  formModel = { name: '', description: '', imageUrl: '' };

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.loading.set(true);
    this.http.get<any[]>('http://localhost:8080/api/categories').subscribe({
      next: (data) => {
        this.categories.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  toggleForm() {
    if (this.showForm()) {
      this.resetForm();
    } else {
      this.showForm.set(true);
    }
  }

  // 👇 NEW: Handles file selection and converts to Base64 👇
  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        // Sets the imageUrl to a Base64 string that can be easily sent in your JSON payload
        this.formModel.imageUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  editCategory(cat: any) {
    // 👇 Ensure imageUrl is pulled from the DB record 👇
    this.formModel = { 
      name: cat.name, 
      description: cat.description,
      imageUrl: cat.imageUrl || '' 
    };
    this.editingId.set(cat.id);
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' }); 
  }

  saveCategory() {
    if (!this.formModel.name) return;

    const id = this.editingId();

    if (id) {
      this.http.put(`http://localhost:8080/api/categories/${id}`, this.formModel).subscribe({
        next: () => {
          this.resetForm();
          this.loadCategories();
        }
      });
    } else {
      this.http.post('http://localhost:8080/api/categories', this.formModel).subscribe({
        next: () => {
          this.resetForm();
          this.loadCategories();
        }
      });
    }
  }

  deleteCategory(cat: any) {
    const confirmMessage = this.translate.instant('ADMIN_CATEGORIES.CONFIRM_DELETE', { name: cat.name });

    if (!confirm(confirmMessage)) return;

    this.http.delete(`http://localhost:8080/api/categories/${cat.id}`).subscribe({
      next: () => {
        this.categories.update(items => items.filter(c => c.id !== cat.id));
      }
    });
  }

  private resetForm() {
    // 👇 Reset imageUrl as well 👇
    this.formModel = { name: '', description: '', imageUrl: '' };
    this.editingId.set(null);
    this.showForm.set(false);
  }
}