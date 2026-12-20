import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Claim, ClaimPayload } from '../models/insurance.models';

@Injectable({ providedIn: 'root' })
export class ClaimService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/claims`;

  getAll(filters?: {
    search?: string;
    status?: string;
    policyId?: number;
  }): Observable<Claim[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status && filters.status.trim().length > 0) {
      params = params.set('status', filters.status.trim());
    }
    if (filters?.policyId !== undefined && filters?.policyId !== null) {
      params = params.set('policyId', String(filters.policyId));
    }
    return this.http.get<Claim[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Claim> {
    return this.http.get<Claim>(`${this.baseUrl}/${id}`);
  }

  create(payload: ClaimPayload): Observable<Claim> {
    return this.http.post<Claim>(this.baseUrl, payload);
  }

  update(id: number, payload: ClaimPayload): Observable<Claim> {
    return this.http.put<Claim>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
