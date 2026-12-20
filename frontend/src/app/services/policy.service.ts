import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Policy, PolicyPayload, PolicyRenewalPayload } from '../models/insurance.models';

@Injectable({ providedIn: 'root' })
export class PolicyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/policies`;

  getAll(filters?: {
    search?: string;
    status?: string;
    customerId?: number;
    productId?: number;
  }): Observable<Policy[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status && filters.status.trim().length > 0) {
      params = params.set('status', filters.status.trim());
    }
    if (filters?.customerId !== undefined && filters?.customerId !== null) {
      params = params.set('customerId', String(filters.customerId));
    }
    if (filters?.productId !== undefined && filters?.productId !== null) {
      params = params.set('productId', String(filters.productId));
    }
    return this.http.get<Policy[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Policy> {
    return this.http.get<Policy>(`${this.baseUrl}/${id}`);
  }

  create(payload: PolicyPayload): Observable<Policy> {
    return this.http.post<Policy>(this.baseUrl, payload);
  }

  update(id: number, payload: PolicyPayload): Observable<Policy> {
    return this.http.put<Policy>(`${this.baseUrl}/${id}`, payload);
  }

  renew(id: number, payload: PolicyRenewalPayload): Observable<Policy> {
    return this.http.post<Policy>(`${this.baseUrl}/${id}/renew`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
