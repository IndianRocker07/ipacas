import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InsuranceProduct, InsuranceProductPayload } from '../models/insurance.models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/insurance-products`;

  getAll(filters?: {
    search?: string;
    active?: boolean | null;
    insuranceType?: string;
  }): Observable<InsuranceProduct[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.active !== undefined && filters?.active !== null) {
      params = params.set('active', String(filters.active));
    }
    if (filters?.insuranceType && filters.insuranceType.trim().length > 0) {
      params = params.set('insuranceType', filters.insuranceType.trim());
    }
    return this.http.get<InsuranceProduct[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<InsuranceProduct> {
    return this.http.get<InsuranceProduct>(`${this.baseUrl}/${id}`);
  }

  create(payload: InsuranceProductPayload): Observable<InsuranceProduct> {
    return this.http.post<InsuranceProduct>(this.baseUrl, payload);
  }

  update(id: number, payload: InsuranceProductPayload): Observable<InsuranceProduct> {
    return this.http.put<InsuranceProduct>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, active: boolean): Observable<InsuranceProduct> {
    return this.http.patch<InsuranceProduct>(`${this.baseUrl}/${id}/status`, { active });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
