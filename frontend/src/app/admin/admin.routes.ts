import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./products/admin-products.component').then(m => m.AdminProductsComponent),
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./products/product-form/product-form.component').then(m => m.ProductFormComponent),
      },
      {
        path: 'products/:id/edit',
        loadComponent: () =>
          import('./products/product-form/product-form.component').then(m => m.ProductFormComponent),
      },
      // 👇 NEW CATEGORIES ROUTE ADDED HERE 👇
      {
        path: 'categories',
        loadComponent: () =>
          import('./categories/admin-categories.component').then(m => m.AdminCategoriesComponent),
      },
      // 👆 -------------------------------- 👆
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/admin-orders.component').then(m => m.AdminOrdersComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./users/admin-users.component').then(m => m.AdminUsersComponent),
      },
    ],
  },
];