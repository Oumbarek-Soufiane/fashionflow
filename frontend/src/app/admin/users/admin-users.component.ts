import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core'; // <-- 1. IMPORTS

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, TranslateModule], // <-- 2. ADD TO IMPORTS
  template: `
    <div class="admin-users">
      <div class="page-header">
        <div>
          <p class="page-eyebrow">{{ 'ADMIN_USERS.EYEBROW' | translate | uppercase }}</p>
          <h1 class="page-title">{{ 'ADMIN_USERS.TITLE' | translate }}</h1>
        </div>
      </div>
      <div class="users-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ 'ADMIN_USERS.TH_NAME' | translate }}</th>
              <th>{{ 'ADMIN_USERS.TH_EMAIL' | translate }}</th>
              <th>{{ 'ADMIN_USERS.TH_ROLE' | translate }}</th>
              <th>{{ 'ADMIN_USERS.TH_ACTIONS' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let u of users()">
              <td>{{ u.firstName }} {{ u.lastName }}</td>
              <td class="mono-cell" dir="ltr">{{ u.email }}</td>
              <td><span class="role-badge" [class]="u.role.toLowerCase()">{{ u.role }}</span></td>
              <td>
                <div class="action-btns">
                  <button class="action-btn edit" style="margin-right: 10px;" (click)="toggleRole(u)">
                    {{ 'ADMIN_USERS.BTN_TOGGLE_ROLE' | translate }}
                  </button>
                  <button class="action-btn delete" (click)="deleteUser(u.id)">
                    {{ 'ADMIN_USERS.BTN_DELETE' | translate }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styleUrls: ['./admin-users.component.scss'],
})
export class AdminUsersComponent implements OnInit {
  private http = inject(HttpClient);
  private translate = inject(TranslateService); // <-- 3. INJECT SERVICE

  users = signal<any[]>([]);

  ngOnInit() {
    this.http.get<any[]>('http://localhost:8080/api/admin/users').subscribe({
      next: u => this.users.set(u),
      error: () => {},
    });
  }

  toggleRole(user: any) {
    const newRole = user.role === 'USER' ? 'ADMIN' : 'USER';
    this.http.patch(`http://localhost:8080/api/admin/users/${user.id}/role`, { role: newRole }).subscribe(() => {
      this.users.update(us => us.map(u => u.id === user.id ? { ...u, role: newRole } : u));
    });
  }

  deleteUser(id: number) {
    // 4. USE TRANSLATE SERVICE FOR ALERTS
    const confirmMessage = this.translate.instant('ADMIN_USERS.CONFIRM_DELETE');
    const isConfirmed = confirm(confirmMessage);
    
    if (isConfirmed) {
      this.http.delete(`http://localhost:8080/api/admin/users/${id}`).subscribe({
        next: () => {
          this.users.update(currentUsers => currentUsers.filter(u => u.id !== id));
        },
        error: (err) => {
          console.error('Error during deletion', err);
          alert(this.translate.instant('ADMIN_USERS.ERR_DELETE'));
        }
      });
    }
  }
}