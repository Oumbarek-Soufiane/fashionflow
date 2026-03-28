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

      <div class="table-controls" *ngIf="showForm()" style="flex-direction: column; gap: 15px; padding: 20px; border: 1px solid #ebedee; background: #f9f9f9; margin-bottom: 20px;">
        <h3 style="margin: 0; font-weight: bold; text-transform: uppercase; font-size: 0.9rem; letter-spacing: 1px;">
          {{ editingId() ? ('ADMIN_PRODUCTS.BTN_EDIT' | translate) : ('ADMIN_CATEGORIES.BTN_ADD' | translate) }}
        </h3>
        
        <div style="display: flex; gap: 15px; align-items: center; width: 100%; flex-wrap: wrap;">
          
          <input type="text" class="search-input" style="flex: 1; min-width: 200px; margin: 0;" 
                 [placeholder]="'ADMIN_CATEGORIES.NAME_PLACEHOLDER' | translate" [(ngModel)]="formModel.name" />
                 
          <input type="text" class="search-input" style="flex: 2; min-width: 250px; margin: 0;" 
                 [placeholder]="'ADMIN_CATEGORIES.DESC_PLACEHOLDER' | translate" [(ngModel)]="formModel.description" />
          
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
              <th>{{ 'ADMIN_CATEGORIES.TH_NAME' | translate }}</th>
              <th>{{ 'ADMIN_CATEGORIES.TH_DESCRIPTION' | translate }}</th>
              <th>ID</th>
              <th>{{ 'ADMIN_PRODUCTS.TH_ACTIONS' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of categories()">
              <td><p class="product-name">{{ c.name }}</p></td>
              <td><p class="text-muted">{{ c.description || '---' }}</p></td>
              <td class="product-id" dir="ltr">#{{ c.id?.slice(0,8) }}...</td>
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
  
  // Track if we are editing an existing category
  editingId = signal<string | null>(null);
  
  formModel = { name: '', description: '' };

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
      // If closing, reset the form completely
      this.resetForm();
    } else {
      this.showForm.set(true);
    }
  }

  // 👇 PRE-FILLS THE FORM FOR EDITING 👇
  editCategory(cat: any) {
    this.formModel = { name: cat.name, description: cat.description };
    this.editingId.set(cat.id);
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to top to see the form
  }

  // 👇 HANDLES BOTH CREATE AND UPDATE 👇
  saveCategory() {
    if (!this.formModel.name) return;

    const id = this.editingId();

    if (id) {
      // UPDATE (PUT)
      this.http.put(`http://localhost:8080/api/categories/${id}`, this.formModel).subscribe({
        next: () => {
          this.resetForm();
          this.loadCategories();
        }
      });
    } else {
      // CREATE (POST)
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

  // Helper to clear everything out
  private resetForm() {
    this.formModel = { name: '', description: '' };
    this.editingId.set(null);
    this.showForm.set(false);
  }
}