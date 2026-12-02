
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import { ApiService } from '../core/api.service';
import {
  FieldType,
  FormField,
  FormSummary,
  SessionUser,
  FormDefinition,
  SubmissionsResponse
} from '../core/models';

import { AuthService } from '../core/auth.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive
  ],
  template: `

<ng-container *ngIf="page === 'public'; else nonPublicPage">

  <!-- Standalone public campaign page -->
  <div class="public-page-shell">

    <div class="public-card" *ngIf="publicForm">

      <p class="eyebrow">CAMPAIGN FORM</p>

      <h1>
        {{ publicForm?.definition?.heading || 'Book your test drive' }}
      </h1>

      <p>
        {{ publicForm?.definition?.body || 'Complete the form and our team will contact you.' }}
      </p>

      <form [formGroup]="publicFormGroup" (ngSubmit)="submitPublic()">

        <div
          *ngFor="let f of getPublicFields()"
          class="preview-field"
          [class.invalid-field]="isPublicFieldInvalid(f)">

          <label>
            {{ f.label }}
            <b *ngIf="f.required">*</b>
          </label>

          <input
            *ngIf="['text','email','mobile','date'].includes(f.type)"
            [type]="f.type === 'mobile' ? 'tel' : f.type"
            [placeholder]="f.placeholder || ''"
            [formControlName]="f.id">

          <select *ngIf="f.type === 'dropdown'" [formControlName]="f.id">
            <option value="">Select an option</option>
            <option *ngFor="let option of f.options" [value]="option.value">
              {{ option.label }}
            </option>
          </select>

          <div *ngIf="f.type === 'radio'">
            <label *ngFor="let option of f.options" class="choice-option">
              <input
                type="radio"
                [name]="f.id"
                [formControlName]="f.id"
                [value]="option.value">
              {{ option.label }}
            </label>
          </div>

          <div *ngIf="f.type === 'checkbox'" [formGroupName]="f.id">
            <label *ngFor="let option of f.options" class="choice-option">
              <input type="checkbox" [formControlName]="option.value">
              {{ option.label }}
            </label>
          </div>

          <textarea
            *ngIf="f.type === 'textarea'"
            [placeholder]="f.placeholder || ''"
            [formControlName]="f.id"
            rows="3"></textarea>

          <label class="consent" *ngIf="f.type === 'consent checkbox'">
            <input type="checkbox" [formControlName]="f.id">
            {{ f.consentText || 'I agree to be contacted.' }}
          </label>

          <p class="field-error" *ngIf="isPublicFieldInvalid(f)">
            {{ getPublicFieldError(f) }}
          </p>

        </div>

        <button class="primary" type="submit" [disabled]="busy">
          {{ publicForm?.definition?.ctaText || 'Submit' }}
        </button>

      </form>

      <p class="error" *ngIf="error">{{ error }}</p>
      <p class="success" *ngIf="message">{{ message }}</p>

    </div>

    <p *ngIf="!publicForm && !error">Loading campaign...</p>
    <p class="error" *ngIf="!publicForm && error">{{ error }}</p>

  </div>

</ng-container>

<ng-template #nonPublicPage>

  <ng-container *ngIf="page === 'login'; else dashboardShell">

    <!-- LOGIN PAGE -->
    <section class="narrow login-page">

      <p class="eyebrow">FORMFLOW ADMIN</p>
      <h1>Welcome back</h1>

      <p class="muted">
        Sign in to manage your campaigns and forms.
      </p>

      <form
        [formGroup]="loginForm"
        (ngSubmit)="login()"
        class="panel">

        <label>
          Email
          <input
            type="email"
            formControlName="email"
            placeholder="Enter your email"
            autocomplete="username">
        </label>

        <label>
          Password
          <input
            type="password"
            formControlName="password"
            placeholder="Enter your password"
            autocomplete="current-password">
        </label>

        <button
          class="primary"
          type="submit"
          [disabled]="loginForm.invalid || busy">
          Sign in
        </button>

      </form>

      <p class="error" *ngIf="error">{{ error }}</p>

    </section>

  </ng-container>

</ng-template>

  <ng-template #dashboardShell>

    <div class="app-shell dashboard-layout">

      <!-- SIDEBAR -->
      <aside class="sidebar">

        <a class="brand" routerLink="/admin/forms">
          <span class="brand-mark">F</span>
          <span>FormFlow</span>
        </a>

        <p class="sidebar-label">WORKSPACE</p>

        <nav class="sidebar-nav" aria-label="Main navigation">

          <a
            routerLink="/admin/forms"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }">
            <span>▦</span>
            Dashboard
          </a>

          <a
            routerLink="/admin/forms"
            routerLinkActive="active">
            <span>▤</span>
            Campaigns
          </a>

          <a
            routerLink="/admin/forms/new"
            routerLinkActive="active">
            <span>＋</span>
            Create Form
          </a>

          <p class="sidebar-label">MANAGEMENT</p>

          <a
            routerLink="/admin/submissions"
            routerLinkActive="active">
            <span>▣</span>
            Submissions
          </a>

          <a
            routerLink="/admin/analytics"
            routerLinkActive="active">
            <span>▥</span>
            Analytics
          </a>

        </nav>

        <div class="sidebar-bottom">

          <div class="user-avatar">
            {{ user?.displayName?.charAt(0)?.toUpperCase() || 'U' }}
          </div>

          <div class="user-details">
            <strong>{{ user?.displayName || 'User' }}</strong>
            <small>{{ user?.role || 'Not logged in' }}</small>
          </div>

          <button
            type="button"
            class="logout-button"
            (click)="logout()">
            Logout
          </button>

        </div>

      </aside>

      <!-- MAIN CONTENT -->
      <div class="main-area">

        <header class="topbar">

          <div>
            <span class="topbar-label">FORMFLOW / WORKSPACE</span>
            <strong>Campaign Management</strong>
          </div>

          <div class="topbar-right">
            <span class="session">
              {{ user?.displayName || 'No active session' }}
              <span *ngIf="user"> · {{ user.role }}</span>
            </span>
          </div>

        </header>

        <main class="container">

          <div class="notice">
            <strong>Database storage enabled</strong>
            — Campaign drafts are saved securely in the backend database.
          </div>

          <ng-container [ngSwitch]="page">

            <!-- DASHBOARD -->
            <section *ngSwitchCase="'forms'">

              <div class="page-head">

                <div>
                  <p class="eyebrow">OVERVIEW</p>
                  <h1>Dashboard</h1>
                  <p class="muted">
                    Monitor your campaigns and manage form activity.
                  </p>
                </div>

                <a
                  class="primary link-button"
                  routerLink="/admin/forms/new">
                  ＋ Create Campaign
                </a>

              </div>

              <!-- SUMMARY CARDS -->
              <div class="summary-grid">

                <div class="summary-card">
                  <div class="summary-icon blue">▤</div>
                  <p>Total Campaigns</p>
                  <h2>{{ forms.length }}</h2>
                  <small>Campaigns saved locally</small>
                </div>

                <div class="summary-card">
                  <div class="summary-icon green">✓</div>
                  <p>Published</p>
                  <h2>{{ countByStatus('published') }}</h2>
                  <small>Published campaigns</small>
                </div>

                <div class="summary-card">
                  <div class="summary-icon orange">✎</div>
                  <p>Drafts</p>
                  <h2>{{ countByStatus('draft') }}</h2>
                  <small>Campaigns in progress</small>
                </div>

                <div class="summary-card">
                  <div class="summary-icon purple">▣</div>
                  <p>Archived</p>
                  <h2>{{ countByStatus('archived') }}</h2>
                  <small>Archived campaigns</small>
                </div>

              </div>

              <!-- CAMPAIGN MANAGEMENT -->
                <div class="section-heading">

                  <div>
                  <h2>Campaign Management</h2>
                  <p>
                    View, search and manage your campaign forms.
                  </p>
                  </div>

                </div>

              <!-- SEARCH AND FILTER -->
              <div class="toolbar panel">

                <input
                  aria-label="Search campaigns"
                  placeholder="Search campaigns..."
                  [(ngModel)]="search"
                  (ngModelChange)="loadForms()">

                <select
                  aria-label="Filter by status"
                  [(ngModel)]="status"
                  (ngModelChange)="loadForms()">

                  <option value="">All status</option>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>

                </select>

                <button
                  class="secondary"
                  type="button"
                  (click)="loadForms()">
                  ↻ Refresh
                </button>

              </div>

              <p class="error" *ngIf="error">{{ error }}</p>

              <!-- CAMPAIGN TABLE -->
              <div class="panel table-wrap">

                <table>

                  <thead>
                    <tr>
                      <th>CAMPAIGN</th>
                      <th>BRAND / MARKET</th>
                      <th>CAMPAIGN SLUG</th>
                      <th>STATUS</th>
                      <th>LAST UPDATED</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>

                    <tr *ngFor="let f of forms">

                      <td>
                        <strong>{{ f.name }}</strong>
                        <small>{{ f.id }}</small>
                      </td>

                      <td>
                        {{ f.brand }} / {{ f.market }}
                      </td>

                      <td>{{ f.campaignSlug }}</td>

                      <td>
                        <span
                          class="status"
                          [ngClass]="f.status">
                          {{ f.status }}
                        </span>
                      </td>

                      <td>
                        {{ f.updatedAt | date:'mediumDate' }}
                      </td>

                      <div class="actions">
                        <a [routerLink]="['/admin/forms', f.id, 'edit']">
                          Edit
                        </a>

                        <a [routerLink]="['/admin/forms', f.id, 'preview']">
                          Preview
                        </a>

                      <button
                        *ngIf="isAdmin"
                        type="button"
                        class="danger"
                        (click)="deleteCampaign(f)"
                        [disabled]="deletingFormId === f.id">
                        {{ deletingFormId === f.id ? 'Deleting...' : 'Delete' }}
                      </button>
                      </div>

                    </tr>

                  </tbody>

                </table>

                <div class="empty" *ngIf="!forms.length">
                  No campaigns found. Create your first campaign.
                </div>

              </div>

            </section>

            <!-- FORM BUILDER -->
            <section *ngSwitchCase="'builder'">

              <p class="eyebrow">FORM CONFIGURATION</p>

              <h1>{{ formId ? 'Edit form' : 'Create a form' }}</h1>

              <form
                [formGroup]="builderForm"
                (ngSubmit)="saveForm()"
                class="panel builder">

                <!-- CAMPAIGN DETAILS -->
                <h2>Campaign details</h2>

                <div class="two-col">

                  <label>
                    Form name
                    <input formControlName="name" placeholder="Form Name">
                  </label>

                  <label>
                    Brand
                    <input formControlName="brand" placeholder="Brand Name">
                  </label>

                  <label>
                    Market
                    <input formControlName="market" placeholder="Market Name">
                  </label>

                  <label>
                    Campaign slug
                    <input
                      formControlName="campaignSlug"
                      placeholder="For eg: ix3-test-drive">
                  </label>

                </div>

                <!-- FORM CONTENT -->
                <h2>Form content</h2>

                <label>
                  Heading
                  <input formControlName="heading">
                </label>

                <label>
                  Body copy
                  <textarea formControlName="body" rows="3"></textarea>
                </label>

                <label>
                  CTA text
                  <input formControlName="ctaText">
                </label>

                <label>
                  Thank-you message
                  <input formControlName="thankYouMessage">
                </label>

                <!-- FORM FIELD BUILDER -->
                <div class="section-title">
                  <h2>Form fields</h2>
                  <p class="muted">
                    Select a field type and add it to your campaign form.
                  </p>
                </div>

                <div class="field-add-toolbar">

                  <select
                    [(ngModel)]="newFieldType"
                    [ngModelOptions]="{ standalone: true }">

                    <option
                      *ngFor="let type of fieldTypeOptions"
                      [ngValue]="type.value">
                      {{ type.label }}
                    </option>

                  </select>

                  <button
                    type="button"
                    class="primary"
                    (click)="addField()">
                    ＋ Add Field
                  </button>

                </div>

                <!-- INDIVIDUAL FIELD SETTINGS -->
                <div
                  class="field-row field-editor"
                  *ngFor="let field of fields; let i = index">

                  <div class="field-editor-content">

                    <h3>Field {{ i + 1 }}</h3>

                    <div class="two-col">

                      <label>
                        Field label
                        <input
                          type="text"
                          [(ngModel)]="field.label"
                          [ngModelOptions]="{ standalone: true }"
                          placeholder="Enter field name">
                      </label>

                      <label>
                        Field type
                        <select
                          [ngModel]="field.type"
                          [ngModelOptions]="{ standalone: true }"
                          (ngModelChange)="changeFieldType(field, $event)">

                          <option
                            *ngFor="let type of fieldTypeOptions"
                            [ngValue]="type.value">
                            {{ type.label }}
                          </option>

                        </select>
                      </label>

                    </div>

                    <label
                      *ngIf="['text','email','mobile','date','textarea'].includes(field.type)">

                      Placeholder text

                      <input
                        type="text"
                        [(ngModel)]="field.placeholder"
                        [ngModelOptions]="{ standalone: true }"
                        placeholder="Enter placeholder text">

                    </label>

                    <label
                      *ngIf="['dropdown','radio','checkbox'].includes(field.type)">

                      Options (separate options with commas)

                      <textarea
                        rows="2"
                        [ngModel]="formatFieldOptions(field)"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="updateFieldOptions(field, $event)"
                        placeholder="Option 1, Option 2, Option 3">
                      </textarea>

                    </label>

                    <label *ngIf="field.type === 'consent checkbox'">

                      Consent statement

                      <textarea
                        rows="2"
                        [(ngModel)]="field.consentText"
                        [ngModelOptions]="{ standalone: true }">
                      </textarea>

                    </label>

                    <label class="required-setting">
                      <input
                        type="checkbox"
                        [(ngModel)]="field.required"
                        [ngModelOptions]="{ standalone: true }">

                      Required field
                    </label>

                  </div>

                  <div class="actions field-actions">

                    <button
                      type="button"
                      class="secondary"
                      (click)="moveField(i, -1)"
                      [disabled]="i === 0">
                      ↑
                    </button>

                    <button
                      type="button"
                      class="secondary"
                      (click)="moveField(i, 1)"
                      [disabled]="i === fields.length - 1">
                      ↓
                    </button>

                    <button
                      type="button"
                      class="danger"
                      (click)="removeField(i)">
                      Remove
                    </button>

                  </div>

                </div>

                <p class="muted" *ngIf="!fields.length">
                  No fields added yet. Select a field type above to get started.
                </p>

                <!-- ACTIONS -->
                <div class="actions">

                  <button
                    type="submit"
                    class="primary"
                    [disabled]="builderForm.invalid || busy">
                    Save draft
                  </button>

                  <button
                    type="button"
                    class="secondary"
                    (click)="preview()">
                    Preview
                  </button>

                  <button
                    *ngIf="isAdmin"
                    type="button"
                    class="secondary"
                    (click)="publish()"
                    [disabled]="!formId || busy">
                    Publish / republish
                  </button>

                </div>

              </form>

              <p class="error" *ngIf="error">{{ error }}</p>
              <p class="success" *ngIf="message">{{ message }}</p>

            </section>

            <!-- PREVIEW PAGE -->
<section *ngSwitchCase="'preview'">

  <p class="eyebrow">PREVIEW</p>

  <h1>Form preview</h1>

  <p class="muted">
    Preview only — you can test the fields here.
    No data will be submitted.
  </p>

  <div class="public-card">

    <h2>
      {{ builderForm.value.heading || 'Book your test drive' }}
    </h2>

    <p>{{ builderForm.value.body }}</p>

    <div
      *ngFor="let f of fields"
      class="preview-field">

      <label>
        {{ f.label }}
        <b *ngIf="f.required">*</b>
      </label>

      <!-- TEXT, EMAIL, MOBILE, DATE -->
      <input
        *ngIf="['text','email','mobile','date'].includes(f.type)"
        [type]="f.type === 'mobile' ? 'tel' : f.type"
        [placeholder]="f.placeholder || ''">

      <!-- DROPDOWN -->
      <select *ngIf="f.type === 'dropdown'">

        <option value="">Select an option</option>

        <option
          *ngFor="let option of f.options"
          [value]="option.value">

          {{ option.label }}

        </option>

      </select>

      <!-- RADIO BUTTONS -->
      <div *ngIf="f.type === 'radio'">

        <label
          *ngFor="let option of f.options"
          class="choice-option">

          <input
            type="radio"
            [name]="'preview_' + f.id"
            [value]="option.value">

          {{ option.label }}

        </label>

      </div>

      <!-- MULTIPLE CHECKBOXES -->
      <div *ngIf="f.type === 'checkbox'">

        <label
          *ngFor="let option of f.options"
          class="choice-option">

          <input
            type="checkbox"
            [value]="option.value">

          {{ option.label }}

        </label>

      </div>

      <!-- TEXTAREA -->
      <textarea
        *ngIf="f.type === 'textarea'"
        [placeholder]="f.placeholder || ''"
        rows="3">
      </textarea>

      <!-- CONSENT -->
      <label
        class="consent"
        *ngIf="f.type === 'consent checkbox'">

        <input type="checkbox">

        {{ f.consentText || 'I agree to be contacted.' }}

      </label>

    </div>

    <!-- CTA BUTTON -->
    <button class="primary" type="button" disabled>
      {{ builderForm.value.ctaText || 'Submit' }}
    </button>

  </div>

  <button
    type="button"
    class="secondary"
    (click)="routerBackToBuilder()">

    Back to form builder

  </button>

</section>

            <!-- ANALYTICS PAGE -->
            <section *ngSwitchCase="'analytics'">

              <p class="eyebrow">PERFORMANCE</p>
              <h1>Analytics</h1>

              <div class="panel">
                <p>
                  Admin-only analytics require a backend session
                  and authorized analytics API.
                </p>

                <p class="muted">
                  No demo metrics are fabricated in this application.
                </p>
              </div>

              <p class="error" *ngIf="error">{{ error }}</p>

            </section>

            <!-- SUBMISSIONS PAGE -->
            <section *ngSwitchCase="'submissions'">

  <p class="eyebrow">LEAD MANAGEMENT</p>
  <h1>Submissions</h1>

  <p class="muted">
    View all responses received from your campaign forms.
  </p>

  <!-- Total submissions -->
    <!-- SUBMISSION SEARCH AND FILTERS -->
  <div class="panel submissions-toolbar">

    <input
      type="text"
      placeholder="Search name, email or mobile..."
      aria-label="Search submissions"
      [(ngModel)]="submissionSearch">

    <select
      aria-label="Filter submissions by campaign"
      [(ngModel)]="selectedCampaign">

      <option value="">All campaigns</option>

      <option
        *ngFor="let campaign of submissionCampaigns"
        [value]="campaign.id">
        {{ campaign.name }}
      </option>

    </select>

        <label>
      From date
      <input
        type="date"
        aria-label="Filter from date"
        [(ngModel)]="submissionStartDate"
        [max]="submissionEndDate || null">
    </label>

    <label>
      To date
      <input
        type="date"
        aria-label="Filter to date"
        [(ngModel)]="submissionEndDate"
        [min]="submissionStartDate || null">
    </label>

    <button
      type="button"
      class="secondary"
      (click)="
      submissionSearch = '';
      selectedCampaign = '';
      submissionStartDate = '';
      submissionEndDate = ''
      ">
      Clear filters
    </button>

    <button
      type="button"
      class="secondary"
      (click)="exportSubmissionsCsv()"
      [disabled]="!filteredSubmissions.length">
      ↓ Export CSV
    </button>

  </div>

  <p class="muted">
    Showing {{ filteredSubmissions.length }} of {{ submissions.length }} submissions.
  </p>
  <div class="panel">
    <p class="muted">Total submissions</p>
    <h2>{{ submissions.length }}</h2>
  </div>

  <!-- Loading -->
  <div class="panel" *ngIf="submissionsBusy">
    <p>Loading submissions...</p>
  </div>

  <!-- Empty state -->
  <div
    class="panel"
    *ngIf="!submissionsBusy && submissions.length === 0 && !error"
  >
    <p>No submissions found.</p>
  </div>

  <!-- Submissions table -->
  <div
    class="panel"
    *ngIf="!submissionsBusy && filteredSubmissions.length > 0"
  >

    <div class="table-responsive">

      <table class="submissions-table">

        <thead>
          <tr>
            <th>Campaign</th>
            <th>Submitted date and time</th>
            <th>Version</th>
            <th>Submission details</th>
          </tr>
        </thead>

        <tbody>

          <tr *ngFor="let item of filteredSubmissions">

            <td>
              <strong>{{ item.campaignName }}</strong>
            </td>

            <td>
              {{ item.createdAt | date:'medium' }}
            </td>

            <td>
              Version {{ item.formVersion }}
            </td>

            <td>
              <button
                type="button"
                class="secondary"
                (click)="viewSubmission(item)">
                View Details
              </button>

              <small class="muted" style="display: block; margin-top: 8px;">
                ID: {{ item.id }}
              </small>
            </td>

          </tr>

        </tbody>

      </table>

    </div>
    <div
      class="empty"
      *ngIf="filteredSubmissions.length === 0 && submissions.length > 0">

      No submissions match your search or campaign filter.

    </div>

  </div>

  
<!-- INDIVIDUAL SUBMISSION DETAILS POPUP -->
<div
  class="submission-modal-overlay"
  *ngIf="selectedSubmission as item"
  (click)="closeSubmissionDetails()">

  <div
    class="submission-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="submission-modal-title"
    (click)="$event.stopPropagation()">

    <div class="details-header">
      <div>
        <p class="eyebrow">LEAD MANAGEMENT</p>
        <h2 id="submission-modal-title">Submission Details</h2>
        <p class="muted">{{ item.campaignName }}</p>
      </div>

      <button
        type="button"
        class="modal-close"
        aria-label="Close submission details"
        (click)="closeSubmissionDetails()">
        &times;
      </button>
    </div>

    <div class="details-meta">

      <div>
        <small class="muted">Submission ID</small>
        <p>{{ item.id }}</p>
      </div>

      <div>
        <small class="muted">Campaign</small>
        <p>{{ item.campaignName }}</p>
      </div>

      <div>
        <small class="muted">Submitted date</small>
        <p>{{ item.createdAt | date:'medium' }}</p>
      </div>

      <div>
        <small class="muted">Form version</small>
        <p>Version {{ item.formVersion }}</p>
      </div>

    </div>

    <h3>Submitted Answers</h3>

    <div
      class="detail-answer"
      *ngFor="let answer of getSubmissionAnswerEntries(item)">

      <div class="muted">{{ answer.label }}</div>
      <strong>{{ answer.value || '—' }}</strong>

    </div>

    <div *ngIf="!getSubmissionAnswerEntries(item).length">
      <p class="muted">No answers available.</p>
    </div>

    <div class="modal-footer">
      <button
        type="button"
        class="secondary"
        (click)="closeSubmissionDetails()">
        Close
      </button>
    </div>

  </div>
</div>

  <!-- NO RESULTS MESSAGE -->
  <div
    class="panel empty"
    *ngIf="
      !submissionsBusy &&
      submissions.length > 0 &&
      filteredSubmissions.length === 0
    ">

    No submissions match your search or campaign filter.

  </div>

  <p class="error" *ngIf="error">{{ error }}</p>

</section>
          </ng-container>

        </main>

      </div>

    </div>

  </ng-template>
  `
})

export class AdminPageComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  private readonly storageKey = 'formflow_campaigns';

  page = 'forms';
  formId = '';

  user: SessionUser | null = null;

  get isAdmin(): boolean {
    return this.auth.hasRole('Admin');
  }

  forms: FormSummary[] = [];
  submissions: Array<{
    id: string;
    formId: string;
    formVersion: number;
    answers: Record<string, unknown>;
    utm?: Record<string, string> | null;
    createdAt: string;
    campaignName: string;
    definition?: FormDefinition;
  }> = [];

  submissionsBusy = false;
    submissionCampaigns: Array<{
    id: string;
    name: string;
  }> = [];
  publicForm?: FormSummary;

  // INDIVIDUAL SUBMISSION DETAILS
  selectedSubmission: any = null;

  // CAMPAIGN DASHBOARD SEARCH
  search = '';
  status = '';

   // SUBMISSIONS FILTERS
  submissionSearch = '';
  selectedCampaign = '';
  submissionStartDate = '';
  submissionEndDate = '';

  busy = false;
  error = '';
  message = '';
  deletingFormId: string | null = null;
  newFieldType: FieldType = 'text';

  fieldTypeOptions: { label: string; value: FieldType }[] = [
    { label: 'Text', value: 'text' },
    { label: 'Email', value: 'email' },
    { label: 'Mobile', value: 'mobile' },
    { label: 'Dropdown', value: 'dropdown' },
    { label: 'Radio', value: 'radio' },
    { label: 'Checkbox', value: 'checkbox' },
    { label: 'Date', value: 'date' },
    { label: 'Textarea', value: 'textarea' },
    { label: 'Consent Checkbox', value: 'consent checkbox' }
  ];

  fields: FormField[] = [
    {
      id: 'fullName',
      type: 'text',
      label: 'Full name',
      required: true,
      placeholder: 'Enter your full name'
    },
    {
      id: 'email',
      type: 'email',
      label: 'Email address',
      required: true,
      placeholder: 'name@example.com'
    },
    {
      id: 'mobile',
      type: 'mobile',
      label: 'Mobile number',
      required: true,
      placeholder: 'Enter mobile number'
    },
    {
      id: 'consent',
      type: 'consent checkbox',
      label: 'Consent',
      required: true,
      consentText: 'I agree to be contacted about this campaign.'
    }
  ];

  publicFields = this.fields;

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  builderForm = this.fb.group({
  name: ['', Validators.required],
  brand: ['', Validators.required],
  market: ['', Validators.required],
  campaignSlug: ['', Validators.required],
  heading: ['', Validators.required],
  body: [''],
  ctaText: ['', Validators.required],
  thankYouMessage: ['']
  });

  publicFormGroup: FormGroup = this.fb.group({});


  ngOnInit(): void {

    this.page = this.route.snapshot.data['page'] || 'forms';
    this.formId = this.route.snapshot.paramMap.get('formId') || '';

    // Verify an existing backend session on the login page.
    if (this.page === 'login') {

      this.auth.checkSession().subscribe(user => {

        this.user = user;

        if (user) {
          this.router.navigateByUrl('/admin/forms');
        }

      });

      return;
    }

    // Protected routes are checked by authGuard.
    this.user = this.auth.getCurrentUser();

    if (this.page === 'forms') {
      this.loadForms();
    }

    if (this.page === 'submissions') {
      this.loadSubmissions();
    }

    if (this.page === 'builder' && this.formId) {
      this.loadForm();
    }

    if (this.page === 'preview' && this.formId) {
      this.loadPreviewForm();
    }

    if (this.page === 'public') {
      this.loadPublicForm();
    }

    if (this.page === 'public' && !this.publicForm) {
      this.buildPublicFormGroup(this.publicFields);
    }

  }

  // GET SUBMISSION FIELD LABEL
  getSubmissionFieldLabel(
    submission: {
      definition?: FormDefinition;
    },
    fieldId: string
  ): string {

    const field = submission.definition?.fields?.find(
      item => item.id === fieldId
    );

    return field?.label || fieldId;
  }

  // OPEN INDIVIDUAL SUBMISSION
  viewSubmission(item: any): void {
    this.selectedSubmission = item;
  }

  // CLOSE INDIVIDUAL SUBMISSION
  closeSubmissionDetails(): void {
    this.selectedSubmission = null;
  }

  // FORMAT SUBMISSION ANSWERS FOR DETAILS VIEW
  getSubmissionAnswerEntries(item: any) {
    return Object.entries(item.answers || {}).map(([fieldId, value]) => {

      let displayValue = '';

      if (Array.isArray(value)) {
        displayValue = value.join(', ');
      } else if (value && typeof value === 'object') {
        displayValue = JSON.stringify(value);
      } else if (typeof value === 'boolean') {
        displayValue = value ? 'Yes' : 'No';
      } else {
        displayValue = String(value ?? '');
      }

      return {
        fieldId,
        label: this.getSubmissionFieldLabel(item, fieldId),
        value: displayValue
      };
    });
  }

    // FILTER SUBMISSIONS
  get filteredSubmissions() {

    const searchTerm = this.submissionSearch.trim().toLowerCase();

    return this.submissions.filter(item => {

      // CAMPAIGN FILTER
      const matchesCampaign =
        !this.selectedCampaign ||
        item.formId === this.selectedCampaign;

      // SEARCH FILTER
      const answerText = Object.values(item.answers || {})
        .map(value => {
          if (Array.isArray(value)) {
            return value.join(' ');
          }

          if (value && typeof value === 'object') {
            return JSON.stringify(value);
          }

          return String(value ?? '');
        })
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !searchTerm ||
        item.campaignName.toLowerCase().includes(searchTerm) ||
        answerText.includes(searchTerm);

      // DATE FILTER
      const submittedDate = new Date(item.createdAt);

      const startDate = this.submissionStartDate
        ? new Date(`${this.submissionStartDate}T00:00:00`)
        : null;

      const endDate = this.submissionEndDate
        ? new Date(`${this.submissionEndDate}T23:59:59.999`)
        : null;

      const matchesStartDate =
        !startDate || submittedDate >= startDate;

      const matchesEndDate =
        !endDate || submittedDate <= endDate;

      return (
        matchesCampaign &&
        matchesSearch &&
        matchesStartDate &&
        matchesEndDate
      );

    });
  }

  // EXPORT FILTERED SUBMISSIONS TO CSV
  exportSubmissionsCsv(): void {

    const headers = [
      'Submission ID',
      'Campaign',
      'Submitted Date',
      'Form Version',
      'Answers'
    ];

    const rows = this.filteredSubmissions.map(item => {

      const answers = Object.entries(item.answers || {})
        .map(([fieldId, value]) => {

          const label = this.getSubmissionFieldLabel(item, fieldId);

          let answerValue = '';

          if (Array.isArray(value)) {
            answerValue = value.join(', ');
          } else if (value && typeof value === 'object') {
            answerValue = JSON.stringify(value);
          } else {
            answerValue = String(value ?? '');
          }

          return `${label}: ${answerValue}`;
        })
        .join(' | ');

      return [
        item.id,
        item.campaignName,
        new Date(item.createdAt).toLocaleString(),
        `Version ${item.formVersion}`,
        answers
      ];
    });

    const escapeCsv = (value: unknown): string => {

      let text = String(value ?? '');

      // Reduce the risk of spreadsheet formula injection.
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map(row => row.map(escapeCsv).join(','))
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'formflow-submissions.csv';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

// LOGOUT
logout(): void {
  if (this.busy) return;

  this.busy = true;

  this.auth.logout().subscribe({
    next: () => {
      this.busy = false;
      this.user = null;
      this.router.navigateByUrl('/admin/login');
    },
    error: () => {
      this.busy = false;
      this.user = null;
      this.router.navigateByUrl('/admin/login');
    }
  });
}

  // LOCAL STORAGE HELPERS

  private getStoredForms(): FormSummary[] {
    try {
      const saved = localStorage.getItem(this.storageKey);
      return saved ? JSON.parse(saved) as FormSummary[] : [];
    } catch {
      return [];
    }
  }

  private saveStoredForms(forms: FormSummary[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(forms));
  }

  // DASHBOARD SUMMARY

  countByStatus(status: string): number {
    return this.forms.filter(
      form => form.status === status
    ).length;
  }

  // LOAD CAMPAIGNS
// SOFT DELETE CAMPAIGN

deleteCampaign(form: FormSummary): void {

  if (!this.isAdmin) {
    this.error = 'Only Admin users can delete campaigns.';
    return;
  }

  if (this.deletingFormId) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to delete "${form.name}"?\n\n` +
    'The campaign will be removed from the active campaign list. ' +
    'Its submissions and form history will be retained.'
  );

  if (!confirmed) {
    return;
  }

  this.deletingFormId = form.id;
  this.error = '';
  this.message = '';

  this.api.deleteForm(form.id).subscribe({

    next: response => {

      // Remove the deleted campaign from the current list.
      this.forms = this.forms.filter(
        item => item.id !== form.id
      );

      this.message =
        response.message || 'Campaign deleted successfully.';

      this.deletingFormId = null;

      // Refresh the dashboard from the backend.
      this.loadForms();

    },

    error: err => {

      this.error = this.apiMessage(err);
      this.deletingFormId = null;

    }

  });
}
  
loadForms(): void {
  this.busy = true;
  this.error = '';

  this.api.forms(this.search, this.status).subscribe({
    next: response => {
      this.forms = response.forms.map((item: any) => ({
        id: item.id,
        name: item.name,
        brand: item.brand,
        market: item.market,
        brandMarketSlug: item.brandMarketSlug ?? item.brand_market_slug ?? '',
        campaignSlug: item.campaignSlug ?? item.campaign_slug,
        status: item.status,
        updatedAt: item.updatedAt ?? item.updated_at,
        createdAt: item.createdAt ?? item.created_at,
        draftVersion: item.draftVersion ?? item.draft_version,
        publishedVersion: item.publishedVersion ?? item.published_version
      }));

      this.busy = false;
    },
    error: err => {
      this.forms = [];
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}

loadSubmissions(): void {
  this.submissionsBusy = true;
  this.error = '';
  this.submissions = [];

  this.api.forms().subscribe({
    next: (response) => {
      const campaignList = response.forms || [];

      this.submissionCampaigns = campaignList.map((campaign: any) => ({
        id: campaign.id,
        name: campaign.name
      }));

      if (campaignList.length === 0) {
        this.submissionsBusy = false;
        return;
      }

      const requests = campaignList.map(campaign =>
        this.api.formSubmissions(campaign.id)
      );

      forkJoin(requests).subscribe({
        next: (responses: SubmissionsResponse[]) => {
          const allSubmissions = responses.flatMap((result, index) => {
            const campaign = campaignList[index];

            return (result.submissions || []).map(submission => ({
              ...submission,
              campaignName: campaign.name
            }));
          });

          this.submissions = allSubmissions.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime()
          );

          this.submissionsBusy = false;
        },
        error: (err) => {
          console.error('Unable to load submissions:', err);
          this.error = 'Unable to load submissions. Please try again.';
          this.submissionsBusy = false;
        }
      });
    },
    error: (err) => {
      console.error('Unable to load campaigns:', err);
      this.error = 'Unable to load campaigns for the submissions dashboard.';
      this.submissionsBusy = false;
    }
  });
}
  // LOAD EXISTING FORM FOR EDITING

  
loadForm(): void {
  if (!this.formId) {
    this.error = 'Campaign ID is missing.';
    return;
  }

  this.busy = true;
  this.error = '';

  this.api.form(this.formId).subscribe({
    next: response => {
      const item: any = response.form;

      this.builderForm.patchValue({
        name: item.name,
        brand: item.brand,
        market: item.market,
        campaignSlug: item.campaignSlug ?? item.campaign_slug,
        heading: item.definition?.heading || '',
        body: item.definition?.body || '',
        ctaText: item.definition?.ctaText || '',
        thankYouMessage: item.definition?.thankYouMessage || ''
      });

      this.fields = item.definition?.fields || this.fields;

      this.error = '';
      this.message = '';
      this.busy = false;
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}

  // LOAD SAVED FORM FOR PREVIEW


loadPreviewForm(): void {
  if (!this.formId) {
    this.error = 'Campaign ID is missing.';
    return;
  }

  this.busy = true;
  this.error = '';

  this.api.form(this.formId).subscribe({
    next: response => {
      const form = response.form;

      this.builderForm.patchValue({
        name: form.name,
        brand: form.brand,
        market: form.market,
        campaignSlug: form.campaignSlug,
        heading: form.definition?.heading || '',
        body: form.definition?.body || '',
        ctaText: form.definition?.ctaText || '',
        thankYouMessage: form.definition?.thankYouMessage || ''
      });

      this.fields = form.definition?.fields || [];

      this.error = '';
      this.message = '';
      this.busy = false;
    },

    error: err => {
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}


  // LOGIN

// LOGIN USING NODE.JS BACKEND

login(): void {

  if (this.loginForm.invalid || this.busy) {
    this.loginForm.markAllAsTouched();
    return;
  }

  this.busy = true;
  this.error = '';

  const { email, password } = this.loginForm.getRawValue();

  this.auth.login(
    email || '',
    password || ''
  ).subscribe({

    next: (user) => {

      this.busy = false;
      this.user = user;

      this.loginForm.reset();

      this.router.navigateByUrl('/admin/forms');

    },

    error: (err) => {

      this.busy = false;

      this.error =
        err?.error?.message ||
        'Invalid email or password. Please try again.';

    }

  });

}

  // ADD FIELD

  addField(): void {

  const id = `field_${Date.now()}`;

  const field: FormField = {
    id,
    type: this.newFieldType,
    label: '',
    required: false,
    placeholder: '',
    options: [],
    consentText: ''
  };

  this.fields = [...this.fields, field];

  this.error = '';
  this.message = '';
}

  private getFieldLabel(type: FieldType): string {

    const labels: Record<FieldType, string> = {
      text: 'New text field',
      email: 'Email address',
      mobile: 'Mobile number',
      dropdown: 'Dropdown field',
      radio: 'Radio field',
      checkbox: 'Checkbox field',
      date: 'Date field',
      textarea: 'Textarea field',
      'consent checkbox': 'Consent'
    };

    return labels[type];
  }

  private isChoiceField(type: FieldType): boolean {
    return ['dropdown', 'radio', 'checkbox'].includes(type);
  }

  // CHANGE FIELD TYPE

  changeFieldType(field: FormField, type: FieldType): void {

    field.type = type;

    if (this.isChoiceField(type)) {

      if (!field.options || !field.options.length) {
        field.options = [
          { label: 'Option 1', value: 'option_1' },
          { label: 'Option 2', value: 'option_2' }
        ];
      }

    } else {
      field.options = [];
    }

    if (type === 'consent checkbox' && !field.consentText) {
      field.consentText = 'I agree to be contacted about this campaign.';
    }
  }

  // FIELD OPTIONS

  formatFieldOptions(field: FormField): string {
    return field.options?.map(option => option.label).join(', ') || '';
  }

  updateFieldOptions(field: FormField, value: string): void {

    field.options = value
      .split(',')
      .map(option => option.trim())
      .filter(option => option.length > 0)
      .map(option => ({
        label: option,
        value: this.makeOptionValue(option)
      }));
  }

  private makeOptionValue(value: string): string {

    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  // REMOVE FIELD

  removeField(index: number): void {
    this.fields = this.fields.filter(
      (_, i) => i !== index
    );
  }

  // REORDER FIELD

  moveField(index: number, direction: number): void {

    const next = index + direction;

    if (next < 0 || next >= this.fields.length) return;

    const copy = [...this.fields];

    [copy[index], copy[next]] = [copy[next], copy[index]];

    this.fields = copy;
  }

  // SAVE FORM LOCALLY

  
saveForm(onSaved?: () => void): void {
  if (this.builderForm.invalid) {
    this.builderForm.markAllAsTouched();
    this.error = 'Please complete all required fields.';
    return;
  }

  const v = this.builderForm.getRawValue();

  const makeSlug = (value: string): string =>
    value.toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const payload = {
    name: v.name!,
    brand: v.brand!,
    market: v.market!,
    brandMarketSlug: `${makeSlug(v.brand!)}-${makeSlug(v.market!)}`,
    campaignSlug: makeSlug(v.campaignSlug!),
    definition: {
      heading: v.heading!,
      body: v.body || '',
      ctaText: v.ctaText!,
      thankYouMessage: v.thankYouMessage || '',
      fields: this.fields
    }
  };

  this.busy = true;
  this.error = '';
  this.message = '';

  const request = this.formId
    ? this.api.updateForm(this.formId, payload)
    : this.api.createForm(payload);

  request.subscribe({
    next: response => {
      this.formId = response.formId;
      this.message = 'Draft saved successfully to the database.';
      this.error = '';
      this.busy = false;

      this.loadForms();
      onSaved?.();
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}

  // PUBLISH FORM LOCALLY

  
publish(): void {
  if (!this.isAdmin) {
    this.error = 'Only Admin users can publish campaigns.';
    return;
  }

  if (!this.formId) {
    this.error = 'Please save the draft before publishing.';
    return;
  }

  this.busy = true;
  this.error = '';
  this.message = '';

  this.api.publishForm(this.formId).subscribe({
    next: response => {
      this.message = response.message || 'Campaign published successfully.';
      this.error = '';
      this.busy = false;

      this.loadForms();
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}

 // PREVIEW


preview(): void {
  if (this.builderForm.invalid) {
    this.builderForm.markAllAsTouched();
    this.error = 'Please complete all required campaign details before previewing.';
    return;
  }

  this.error = '';

  this.saveForm(() => {
    if (!this.formId) {
      this.error = 'Unable to load campaign preview.';
      return;
    }

    this.router.navigateByUrl(
      `/admin/forms/${this.formId}/preview`
    );
  });
}


  routerBackToBuilder(): void {

    const destination = this.formId
      ? `/admin/forms/${this.formId}/edit`
      : '/admin/forms/new';

    this.router.navigateByUrl(destination);
  }

  // GET PUBLIC FORM FIELDS

  getPublicFields(): FormField[] {
    return this.publicForm?.definition?.fields || this.publicFields;
  }

  // DYNAMIC PUBLIC FORM BUILDER

  private buildPublicFormGroup(fields: FormField[]): void {

    const controls: Record<string, any> = {};

    fields.forEach(field => {

      const validators = [];

      if (field.required) {
        validators.push(
          field.type === 'consent checkbox'
            ? Validators.requiredTrue
            : Validators.required
        );
      }

      if (field.type === 'email') {
        validators.push(Validators.email);
      }

      if (field.type === 'mobile') {
        validators.push(
          Validators.pattern(/^[0-9+\-\s()]{7,20}$/)
        );
      }

      // MULTIPLE CHECKBOX FIELD
      if (field.type === 'checkbox') {

        const optionControls: Record<string, any> = {};

        (field.options || []).forEach(option => {
          optionControls[option.value] = [false];
        });

        controls[field.id] = this.fb.group(
          optionControls,
          {
            validators: field.required
              ? [this.atLeastOneChecked]
              : []
          }
        );

      } else {

        const initialValue =
          field.type === 'consent checkbox' ? false : '';

        controls[field.id] = this.fb.control(
          initialValue,
          validators
        );

      }

    });

    this.publicFormGroup = this.fb.group(controls);
  }

  // VALIDATE THAT AT LEAST ONE CHECKBOX OPTION IS SELECTED

  private atLeastOneChecked(
    control: AbstractControl
  ): ValidationErrors | null {

    const values = Object.values(control.value || {});

    return values.some(value => value === true)
      ? null
      : { required: true };
  }

  // CHECK WHETHER A PUBLIC FORM FIELD IS INVALID
isPublicFieldInvalid(field: FormField): boolean {
  const control = this.publicFormGroup.get(field.id);

  return !!(
    control &&
    control.invalid &&
    (control.touched || control.dirty)
  );
}

// GET THE APPROPRIATE VALIDATION MESSAGE
getPublicFieldError(field: FormField): string {
  const control = this.publicFormGroup.get(field.id);

  if (!control || !control.errors) {
    return '';
  }

  if (control.errors['required'] || control.errors['requiredTrue']) {
    if (field.type === 'consent checkbox') {
      return 'Please accept the consent to continue.';
    }

    if (field.type === 'checkbox') {
      return 'Please select at least one option.';
    }

    return `${field.label} is required.`;
  }

  if (control.errors['email']) {
    return 'Please enter a valid email address.';
  }

  if (control.errors['pattern'] && field.type === 'mobile') {
    return 'Please enter a valid mobile number.';
  }

  return 'Please enter a valid value.';
  }

  // LOAD PUBLIC FORM FROM BACKEND

  
loadPublicForm(): void {
  const p = this.route.snapshot.paramMap;

  this.api.publicForm(
    p.get('brandMarketSlug') || '',
    p.get('campaignSlug') || ''
  ).subscribe({

    next: response => {
      this.publicForm = response.form;

      this.buildPublicFormGroup(
        response.form.definition?.fields || this.publicFields
      );

      this.error = '';
    },

    error: err => {
      this.buildPublicFormGroup(this.publicFields);
      this.error = this.apiMessage(err);
    }

  });
}


  // SUBMIT PUBLIC FORM

  submitPublic(): void {

    if (this.publicFormGroup.invalid) {

      this.publicFormGroup.markAllAsTouched();
      return;

    }

    const p = this.route.snapshot.paramMap;

    const params = new URLSearchParams(window.location.search);

    const utm: Record<string, string> = {};

    [
      'utm_source',
      'utm_medium',
      'utm_campaign'
    ].forEach(k => {

      const value = params.get(k);

      if (value) {
        utm[k] = value;
      }

    });

    // Prepare submission data
    const rawValues = this.publicFormGroup.getRawValue();

    const submissionData: Record<string, unknown> = {};

    this.getPublicFields().forEach(field => {

      const value = rawValues[field.id];

      // Convert multiple checkbox values into an array
      if (field.type === 'checkbox') {

        const selectedOptions = Object.entries(value || {})
          .filter(([_, selected]) => selected === true)
          .map(([optionValue]) => optionValue);

        submissionData[field.id] = selectedOptions;

      } else {

        submissionData[field.id] = value;

      }

    });

    this.busy = true;
    this.error = '';
    this.message = '';

    this.api.submitPublicForm(
      p.get('brandMarketSlug') || '',
      p.get('campaignSlug') || '',
      submissionData,
      utm
    ).subscribe({

      next: () => {

        this.busy = false;

        this.message =
          this.publicForm?.definition?.thankYouMessage ||
          'Thank you. Your request has been received.';

        this.buildPublicFormGroup(this.getPublicFields());

      },

      error: err => {

        this.busy = false;
        this.error = this.apiMessage(err);

      }

    });
  }

  // API ERROR MESSAGE

  private apiMessage(err: any): string {

    return err?.error?.message ||
      'Could not connect to the backend API. Check the API URL, server status, and endpoint contract.';

  }

}