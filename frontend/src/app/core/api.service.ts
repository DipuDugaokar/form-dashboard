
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


  // BRAND AND MARKET OPTIONS

  getOptions() {
    return this.http.get<{
      success: boolean;
      brands: Array<{
        id: string;
        name: string;
        isActive: number;
      }>;
      markets: Array<{
        id: string;
        name: string;
        isActive: number;
      }>;
    }>(
      `${this.base}/options`,
      { withCredentials: true }
    );
  }

  createOption(
    type: 'brands' | 'markets',
    name: string
  ) {
    return this.http.post<ApiMessageResponse>(
      `${this.base}/options/${type}`,
      { name },
      { withCredentials: true }
    );
  }

  updateOption(
    type: 'brands' | 'markets',
    id: string,
    name: string
  ) {
    return this.http.put<ApiMessageResponse>(
      `${this.base}/options/${type}/${encodeURIComponent(id)}`,
      { name },
      { withCredentials: true }
    );
  }

  updateOptionStatus(
    type: 'brands' | 'markets',
    id: string,
    isActive: boolean
  ) {
    return this.http.patch<ApiMessageResponse>(
      `${this.base}/options/${type}/${encodeURIComponent(id)}/status`,
      { isActive },
      { withCredentials: true }
    );
  }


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
  uploadBanner(file: File) {
    const formData = new FormData();

    formData.append('banner', file);

    return this.http.post<{
      success: boolean;
      message: string;
      bannerUrl: string;
    }>(
      `${this.base}/forms/banner`,
      formData,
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

  // SOFT DELETE CAMPAIGN
  deleteForm(id: string) {
  return this.http.post<ApiMessageResponse>(
    `${this.base}/forms/${encodeURIComponent(id)}/delete`,
    {},
    { withCredentials: true }
  );
  }

  archiveForm(id: string) {
    return this.http.post<{
      success: boolean;
      message: string;
    }>(
      `${this.base}/forms/${encodeURIComponent(id)}/archive`,
      {},
      { withCredentials: true }
    );
  }

  unarchiveForm(id: string) {
    return this.http.post<{
      success: boolean;
      message: string;
    }>(
      `${this.base}/forms/${encodeURIComponent(id)}/unarchive`,
      {},
      { withCredentials: true }
    );
  }
  // RESTORE DELETED CAMPAIGN
  restoreForm(id: string) {
    return this.http.post<ApiMessageResponse>(
      `${this.base}/forms/${encodeURIComponent(id)}/restore`,
      {},
      { withCredentials: true }
    );
  }


  // GET DELETED CAMPAIGNS
  deletedForms(search = '') {
    let params = new HttpParams();

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<{ success: boolean; forms: FormSummary[] }>(
      `${this.base}/forms/deleted`,
      { params, withCredentials: true }
    );
  }


  // GET DELETED CAMPAIGN DETAILS
  deletedFormDetails(id: string) {
    return this.http.get<{
      success: boolean;
      form: any;
      versions: any[];
    }>(
      `${this.base}/forms/deleted/${encodeURIComponent(id)}/details`,
      { withCredentials: true }
    );
  }

  // GET CAMPAIGN VERSION HISTORY
  getFormVersions(id: string) {
    return this.http.get<{
      success: boolean;
      form: any;
      versions: any[];
    }>(
      `${this.base}/forms/${encodeURIComponent(id)}/versions`,
      { withCredentials: true }
    );
  }


  // CAMPAIGN SUBMISSIONS

  // ALL CAMPAIGN SUBMISSIONS
  allSubmissions() {
  return this.http.get<SubmissionsResponse>(
    `${this.base}/forms/submissions`,
    { withCredentials: true }
  );
  }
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


  analyticsOverview() {
    return this.http.get<{
      success: boolean;
      overview: {
        totalCampaigns: number;
        publishedCampaigns: number;
        draftCampaigns: number;
        archivedCampaigns: number;
        totalSubmissions: number;
      };
    }>(
      `${this.base}/analytics/overview`,
      { withCredentials: true }
    );
  }


analyticsSubmissionTrend(startDate: string, endDate: string) {
  const params =
    `?startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}`;

  return this.http.get<{
    success: boolean;
    startDate: string;
    endDate: string;
    trend: Array<{ date: string; count: number }>;
  }>(
    `${this.base}/analytics/submission-trend${params}`,
    { withCredentials: true }
  );
}

analyticsCampaignPerformance(startDate: string, endDate: string) {
  const params =
    `?startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}`;

  return this.http.get<{
    success: boolean;
    startDate: string;
    endDate: string;
    campaigns: Array<{
      campaignId: string;
      campaignName: string;
      campaignStatus: string;
      campaignDeleted: boolean;
      submissionCount: number;
    }>;
  }>(
    `${this.base}/analytics/campaign-performance${params}`,
    { withCredentials: true }
  );
}

analyticsUtmPerformance(startDate: string, endDate: string) {
  const params =
    `?startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}`;

  return this.http.get<{
    success: boolean;
    startDate: string;
    endDate: string;
    totalTrackedSubmissions: number;
    uniqueSources: number;
    sources: Array<{
      source: string;
      submissionCount: number;
    }>;
    mediums: Array<{
      medium: string;
      submissionCount: number;
    }>;
    campaigns: Array<{
      campaign: string;
      submissionCount: number;
    }>;
  }>(
    `${this.base}/analytics/utm-performance${params}`,
    { withCredentials: true }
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
