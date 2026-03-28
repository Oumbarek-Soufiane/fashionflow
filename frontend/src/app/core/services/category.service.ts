import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Category } from '../models'; // Ensure Category is in your models index.ts

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiUrl}/categories`;

  // ── Public (Guest + User) ─────────────────────────────────
  
  /**
   * Fetches all categories from the database
   */
  getAll(): Observable<Category[]> {
    return this.http.get<Category[]>(this.API);
  }

  /**
   * Fetches a single category by its UUID
   */
  getById(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.API}/${id}`);
  }

  // ── Admin / Staff only ────────────────────────────────────

  /**
   * Creates a new dynamic category
   */
  create(data: Partial<Category>): Observable<Category> {
    // We send a regular JSON body, unlike the multipart product creation
    return this.http.post<Category>(this.API, data);
  }

  /**
   * Updates an existing category (Name or Description)
   */
  update(id: string, data: Partial<Category>): Observable<Category> {
    return this.http.put<Category>(`${this.API}/${id}`, data);
  }

  /**
   * Deletes a category. 
   * Note: The backend will likely fail this if products are still linked.
   */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`);
  }
}