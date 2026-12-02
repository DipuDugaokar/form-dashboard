
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';

import {
  SessionUser,
  FormSummary,
  CreateFormPayload,
  FormsResponse,
  FormResponse,
  SaveFormResponse,
  ApiMessageResponse,
  FormDefinition,
  SubmissionsResponse
} from './models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  // AUTHENTICATION

  session() {
    return this.http.get<{ user: SessionUser }>(
      `${this.base}/auth/session`,
      { withCredentials: true }
    );
  }

  login(email: string, password: string) {
    return this.http.post<{ user: SessionUser }>(
      `${this.base}/auth/login`,
      { email, password },
      { withCredentials: true }
    );
  }

  logout() {
    return this.http.post<void>(
      `${this.base}/auth/logout`,
      {},
      { withCredentials: true }
    );
  }

  // CAMPAIGNS

  forms(search = '', status = '') {
    let params = new HttpParams();

    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);

    return this.http.get<FormsResponse>(
      `${this.base}/forms`,
      { params, withCredentials: true }
    );
  }

  form(id: string) {
    return this.http.get<FormResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  createForm(payload: CreateFormPayload) {
    return this.http.post<SaveFormResponse>(
      `${this.base}/forms`,
      payload,
      { withCredentials: true }
    );
  }

  updateForm(id: string, payload: CreateFormPayload) {
    return this.http.put<SaveFormResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}/draft`,
      payload,
      { withCredentials: true }
    );
  }

  publishForm(id: string) {
    return this.http.post<ApiMessageResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}/publish`,
      {},
      { withCredentials: true }
    );
  }

  archiveForm(id: string) {
    return this.http.post<ApiMessageResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}/archive`,
      {},
      { withCredentials: true }
    );
  }

  // SOFT DELETE CAMPAIGN
  deleteForm(id: string) {
  return this.http.post<ApiMessageResponse>(
    `${this.base}/forms/${encodeURIComponent(id)}/delete`,
    {},
    { withCredentials: true }
  );
  }

  // CAMPAIGN SUBMISSIONS

  formSubmissions(id: string) {
    return this.http.get<SubmissionsResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}/submissions`,
      { withCredentials: true }
    );
  }

  // PUBLIC FORM METHODS
  // These endpoints will be connected after the public backend routes are implemented.

  publicForm(brandMarketSlug: string, campaignSlug: string) {
    return this.http.get<FormResponse>(
      `${this.base}/public/forms/${encodeURIComponent(brandMarketSlug)}/${encodeURIComponent(campaignSlug)}`
    );
  }

  submitPublicForm(
    brandMarketSlug: string,
    campaignSlug: string,
    answers: Record<string, unknown>,
    utm: Record<string, string>
  ) {
    return this.http.post<{ submissionId: string; receivedAt: string }>(
      `${this.base}/public/forms/${encodeURIComponent(brandMarketSlug)}/${encodeURIComponent(campaignSlug)}/submissions`,
      { answers, utm }
    );
  }

  // ANALYTICS
  // Backend analytics endpoint will be implemented separately.

  analytics(from: string, to: string) {
    return this.http.get<unknown>(
      `${this.base}/analytics`,
      { params: { from, to }, withCredentials: true }
    );
  }

  submissions(from: string, to: string) {
    return this.http.get<unknown[]>(
      `${this.base}/submissions`,
      { params: { from, to }, withCredentials: true }
    );
  }

  // AI FORM ASSISTANT

  suggestForm(brief: string) {
    return this.http.post<{
      heading: string;
      body: string;
      ctaText: string;
      fields: FormDefinition['fields'];
    }>(
      `${this.base}/ai/form-assistant`,
      { brief }
    );
  }
}
