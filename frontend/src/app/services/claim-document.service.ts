import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ClaimDocument, ClaimDocumentPayload } from '../models/insurance.models';

@Injectable({ providedIn: 'root' })
export class ClaimDocumentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/claim-documents`;

  getAll(filters?: {
    search?: string;
    claimId?: number;
    verificationStatus?: string;
  }): Observable<ClaimDocument[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.claimId !== undefined && filters?.claimId !== null) {
      params = params.set('claimId', String(filters.claimId));
    }
    if (filters?.verificationStatus && filters.verificationStatus.trim().length > 0) {
      params = params.set('verificationStatus', filters.verificationStatus.trim());
    }
    return this.http.get<ClaimDocument[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<ClaimDocument> {
    return this.http.get<ClaimDocument>(`${this.baseUrl}/${id}`);
  }

  create(payload: ClaimDocumentPayload): Observable<ClaimDocument> {
    return this.http.post<ClaimDocument>(this.baseUrl, payload);
  }

  update(id: number, payload: ClaimDocumentPayload): Observable<ClaimDocument> {
    return this.http.put<ClaimDocument>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
