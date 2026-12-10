import { environment } from '../../environments/environment';
import { CampaignTableComponent } from
'../shared/components/campaign-table/campaign-table.component';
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
    RouterLinkActive,
    CampaignTableComponent
  ],
  templateUrl: './admin-page.component.html',
  styleUrls: ['./admin-page.component.css']
  template: `

<ng-container *ngIf="page === 'public'; else nonPublicPage">

  <!-- Standalone public campaign page -->
  <div class="public-page-shell campaign-public-page">

    <div class="public-card campaign-public-card" *ngIf="publicForm">
      <!-- Campaign banner -->
      <img
        *ngIf="publicForm?.definition?.bannerImageUrl"
        [src]="getBannerImageSrc(publicForm?.definition?.bannerImageUrl)"
        alt="Campaign banner"
        class="public-campaign-banner">
      <!-- <p class="eyebrow">CAMPAIGN FORM</p> -->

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
    <section class="narrow login-page formflow-login-page">

      <p class="eyebrow">FORMFLOW ADMIN</p>
      <h1>Welcome back</h1>

      <p class="muted">
        Sign in to manage your campaigns and forms.
      </p>

      <form
        [formGroup]="loginForm"
        (ngSubmit)="login()"
        class="panel formflow-login-card">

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

        <a class="brand" routerLink="/admin/dashboard">   
          <span class="brand-mark">F</span>
          <span>Form Dashboard</span>
        </a>

        <nav class="sidebar-nav" aria-label="Main navigation">

          <a
            routerLink="/admin/dashboard"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }">
            <span>▦</span>
            Dashboard
          </a>

          <a
            routerLink="/admin/forms"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }">
            <span>▤</span>
            Campaigns
          </a>

          <a
            routerLink="/admin/forms/new"
            routerLinkActive="active">
            <span>＋</span>
            Create Campaign
          </a>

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
            <span class="topbar-label">FORM DASHBOARD / {{ topbarTitle }}</span>
          </div>

          <div class="topbar-right">
            <span class="session">
              {{ user?.displayName || 'No active session' }}
              <span *ngIf="user"> · {{ user.role }}</span>
            </span>
          </div>

        </header>

        <main class="container">

          <ng-container [ngSwitch]="page">

            <!-- DASHBOARD -->
            <section *ngSwitchCase="'dashboard'">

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
                  <small>Campaigns saved in the database</small>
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
                  <h2>{{ archivedForms.length }}</h2>
                  <small>Archived campaigns</small>
                </div>

              </div>

              <!-- CAMPAIGN STATUS OVERVIEW -->
              <div class="dashboard-insights-grid">

                <div class="panel dashboard-insight-card">
                  <h2>Campaign Status Overview</h2>
                  <p class="muted">Current campaign distribution</p>

                  <div class="dashboard-status-row">
                    <span>Drafts</span>
                    <strong>{{ dashboardDraftCount }}</strong>
                  </div>

                  <div class="dashboard-status-track">
                    <div
                      class="dashboard-status-fill draft-fill"
                      [style.width.%]="dashboardTotalCampaigns
                        ? (dashboardDraftCount / dashboardTotalCampaigns) * 100
                        : 0">
                    </div>
                  </div>

                  <div class="dashboard-status-row">
                    <span>Published</span>
                    <strong>{{ dashboardPublishedCount }}</strong>
                  </div>

                  <div class="dashboard-status-track">
                    <div
                      class="dashboard-status-fill published-fill"
                      [style.width.%]="dashboardTotalCampaigns
                        ? (dashboardPublishedCount / dashboardTotalCampaigns) * 100
                        : 0">
                    </div>
                  </div>

                  <div class="dashboard-status-row">
                    <span>Archived</span>
                    <strong>{{ dashboardArchivedCount }}</strong>
                  </div>

                  <div class="dashboard-status-track">
                    <div
                      class="dashboard-status-fill archived-fill"
                      [style.width.%]="dashboardTotalCampaigns
                        ? (dashboardArchivedCount / dashboardTotalCampaigns) * 100
                        : 0">
                    </div>
                  </div>
                </div>

              </div>

              <!-- MONTHLY CAMPAIGN CREATION TREND -->
              <div class="panel monthly-trend-panel">

                <div class="panel-header">
                  <div>
                    <h2>Monthly Campaign Creation Trend</h2>
                    <p class="muted">
                      Campaigns created during the last six months
                    </p>
                  </div>
                </div>

                <div class="monthly-trend-chart">

                  <div
                    class="monthly-trend-column"
                    *ngFor="let item of monthlyCampaignTrend">

                    <strong>{{ item.count }}</strong>

                    <div class="monthly-trend-bar-area">
                      <div
                        class="monthly-trend-bar"
                        [style.height.%]="
                          (item.count / maxMonthlyCampaignCount) * 100
                        ">
                      </div>
                    </div>

                    <span>{{ item.month }}</span>

                  </div>

                </div>

                <p
                  class="muted"
                  *ngIf="!hasMonthlyCampaignData">
                  No campaigns were created during this period.
                </p>

              </div>

              <!-- RECENT CAMPAIGNS AND QUICK ACTIONS -->
              <div class="dashboard-bottom-grid">

                <div class="panel">
                  <div class="panel-header">
                    <div>
                      <h2>Recently Updated Campaigns</h2>
                      <p class="muted">Your five latest campaign updates</p>
                    </div>

                    <a routerLink="/admin/forms">View All</a>
                  </div>

                  <div *ngIf="recentCampaigns.length > 0; else noRecentCampaigns">

                    <div
                      class="recent-campaign-row"
                      *ngFor="let campaign of recentCampaigns">

                      <div>
                        <strong>{{ campaign.name }}</strong>
                        <p class="muted">
                          {{ campaign.brand }} / {{ campaign.market }}
                        </p>
                      </div>

                      <div class="recent-campaign-meta">
                        <span class="status" [ngClass]="campaign.status">
                          {{ campaign.status }}
                        </span>

                        <small>{{ campaign.updatedAt | date:'mediumDate' }}</small>
                      </div>

                    </div>

                  </div>

                  <ng-template #noRecentCampaigns>
                    <div class="empty">No campaigns available yet.</div>
                  </ng-template>
                </div>

                <div class="panel dashboard-quick-actions">
                  <h2>Quick Actions</h2>
                  <p class="muted">Quick access to frequently used features</p>

                  <a routerLink="/admin/forms/new" class="secondary">
                    ＋ Create New Campaign
                  </a>

                  <a routerLink="/admin/forms" class="secondary">
                    ▤ Manage Campaigns
                  </a>

                  <a routerLink="/admin/analytics" class="secondary">
                    ▥ View Analytics
                  </a>

                  <a routerLink="/admin/submissions" class="secondary">
                    ▣ View Submissions
                  </a>
                </div>

              </div>

              </section>

              <!-- CAMPAIGNS PAGE -->
              <section *ngSwitchCase="'forms'">

                <div class="page-head">
                  <div>
                    <p class="eyebrow">MANAGEMENT</p>
                    <h1>Campaigns</h1>
                    <p class="muted">
                      View, search and manage your campaign forms.
                    </p>
                  </div>

                  <a
                    class="primary link-button"
                    routerLink="/admin/forms/new">
                    ＋ Create Campaign
                  </a>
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
                  <option value="deleted">Deleted</option>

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

                <div class="panel-header">
                  <div>
                    <h2>Active Campaigns</h2>
                    <p class="muted">
                      View and manage your draft and published campaigns.
                    </p>
                  </div>

                  <span class="status">
                    {{ forms.length }} Active
                  </span>
                </div>

                <table class="campaign-management-table">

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
                        <span class="status" [ngClass]="f.status">
                          {{ f.status }}
                        </span>
                      </td>

                      <td>
                        {{ f.updatedAt | date:'mediumDate' }}
                      </td>

                      <td>
                        <div class="campaign-actions">

                          <a [routerLink]="['/admin/forms', f.id, 'edit']">
                            Edit
                          </a>

                          <a [routerLink]="['/admin/forms', f.id, 'preview']">
                            Preview
                          </a>

                          <button
                            *ngIf="isAdmin"
                            type="button"
                            class="secondary"
                            (click)="archiveCampaign(f)"
                            [disabled]="archivingFormId === f.id">
                            {{ archivingFormId === f.id ? 'Archiving...' : 'Archive' }}
                          </button>

                          <button
                            type="button"
                            class="secondary"
                            (click)="openPublicUrl(f)"
                            [disabled]="f.status !== 'published'">
                            Open Public URL
                          </button>

                          <button
                            type="button"
                            class="secondary"
                            (click)="copyPublicUrl(f)"
                            [disabled]="f.status !== 'published'">
                            Copy URL
                          </button>

                          <button
                            *ngIf="isAdmin"
                            type="button"
                            class="danger"
                            (click)="deleteCampaign(f)"
                            [disabled]="deletingFormId === f.id">
                            {{ deletingFormId === f.id ? 'Deleting...' : 'Delete' }}
                          </button>

                        </div>
                      </td>

                    </tr>
                  </tbody>

                </table>

                <div class="empty" *ngIf="!forms.length">
                  No campaigns found. Create your first campaign.
                </div>

              </div>


              <!-- ARCHIVED CAMPAIGNS SECTION -->
                <div class="panel" *ngIf="isAdmin">
                  <div class="panel-header">
                    <div>
                      <h2>Archived Campaigns</h2>
                      <p class="muted">
                        View and restore campaigns that have been archived.
                      </p>
                    </div>

                    <span class="status">
                      {{ archivedForms.length }} Archived
                    </span>
                  </div>

                  <div class="empty-state" *ngIf="archivedForms.length === 0">
                    No archived campaigns found.
                  </div>

                  <div class="table-wrap" *ngIf="archivedForms.length > 0">
                    <table class="campaign-management-table">
                      <thead>
                        <tr>
                          <th>Campaign Name</th>
                          <th>Brand</th>
                          <th>Market</th>
                          <th>Status</th>
                          <th>Last Updated</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        <tr *ngFor="let f of archivedForms">
                          <td>{{ f.name }}</td>
                          <td>{{ f.brand }}</td>
                          <td>{{ f.market }}</td>
                          <td>
                            <span class="status">Archived</span>
                          </td>
                          <td>{{ f.updatedAt | date:'mediumDate' }}</td>
                          <td>
                            <div class="campaign-actions">
                              <button
                                *ngIf="isAdmin"
                                type="button"
                                class="secondary"
                                (click)="restoreArchivedCampaign(f)"
                                [disabled]="restoringArchivedFormId === f.id">
                                {{ restoringArchivedFormId === f.id ? 'Restoring...' : 'Restore' }}
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

              <!-- DELETED CAMPAIGNS SECTION -->
                <div class="panel" *ngIf="isAdmin">
                  <div class="panel-header">
                    <div>
                      <h2>Deleted Campaigns</h2>
                      <p class="muted">
                        Restore campaigns that were previously deleted.
                      </p>
                    </div>

                    <span class="status">
                      {{ deletedForms.length }} Deleted
                    </span>
                </div>

                <!-- Deleted campaigns table -->
                <div class="table-responsive" *ngIf="deletedForms.length > 0">

                  <table class="submissions-table campaign-management-table">

                    <thead>
                      <tr>
                        <th>Campaign</th>
                        <th>Brand / Market</th>
                        <th>Campaign Slug</th>
                        <th>Deleted Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>

                      <tr *ngFor="let f of deletedForms">

                        <td>
                          <strong>{{ f.name }}</strong>
                          <small>{{ f.id }}</small>
                        </td>

                        <td>
                          {{ f.brand }} / {{ f.market }}
                        </td>

                        <td>{{ f.campaignSlug }}</td>
                        <td>{{ f.deletedAt | date:'medium' }}</td>

                        <td>
                          <span class="deleted-badge">Deleted</span>
                        </td>
                        
                        <td>
                          <div class="campaign-actions">

                            <button
                              *ngIf="isAdmin"
                              type="button"
                              class="secondary"
                              (click)="viewDeletedCampaign(f)"
                              [disabled]="loadingDeletedDetails">
                              View Details
                            </button>

                            <button
                              *ngIf="isAdmin"
                              type="button"
                              class="secondary"
                              (click)="viewVersionHistory(f)"
                              [disabled]="loadingVersionHistory">
                              Version History
                            </button>

                            <button
                              *ngIf="isAdmin"
                              type="button"
                              class="secondary"
                              (click)="restoreCampaign(f)"
                              [disabled]="restoringFormId === f.id">
                              {{ restoringFormId === f.id ? 'Restoring...' : 'Restore' }}
                            </button>

                          </div>
                        </td>


                      </tr>

                    </tbody>

                  </table>

                </div>

                <!-- Empty state -->
                <div class="empty" *ngIf="deletedForms.length === 0">
                  No deleted campaigns found.
                </div>

<!-- DELETED CAMPAIGN DETAILS POPUP -->
<div
  *ngIf="selectedDeletedForm"
  class="deleted-details-overlay">

  <div class="deleted-details-modal">

    <div class="deleted-details-header">
      <h2>Deleted Campaign Details</h2>

      <button
        type="button"
        class="secondary"
        (click)="closeDeletedDetails()">
        Close
      </button>
    </div>

    <h3>Campaign Information</h3>

    <div class="deleted-details-grid">

      <div>
        <strong>Campaign Name</strong>
        <p>{{ selectedDeletedForm.name }}</p>
      </div>

      <div>
        <strong>Campaign ID</strong>
        <p>{{ selectedDeletedForm.id }}</p>
      </div>

      <div>
        <strong>Brand</strong>
        <p>{{ selectedDeletedForm.brand }}</p>
      </div>

      <div>
        <strong>Market</strong>
        <p>{{ selectedDeletedForm.market }}</p>
      </div>

      <div>
        <strong>Campaign Slug</strong>
        <p>{{ selectedDeletedForm.campaignSlug }}</p>
      </div>

      <div>
        <strong>Status</strong>
        <p>{{ selectedDeletedForm.status }}</p>
      </div>

      <div>
        <strong>Created Date</strong>
        <p>{{ selectedDeletedForm.createdAt | date:'medium' }}</p>
      </div>

      <div>
        <strong>Deleted Date</strong>
        <p>{{ selectedDeletedForm.deletedAt | date:'medium' }}</p>
      </div>

    </div>

    <h3>Form Version History</h3>

    <div *ngIf="deletedFormVersions.length > 0">
<div
  class="deleted-version-card"
  *ngFor="let version of deletedFormVersions">

  <h4>Version {{ version.versionNumber }}</h4>

  <p>
    Created:
    {{ version.createdAt | date:'medium' }}
  </p>

  <details>
    <summary>View Form Preview</summary>

    <div
      class="historical-form-preview"
      *ngIf="version.definition as definition">

      <h2>{{ definition.heading || 'Untitled Form' }}</h2>

      <p *ngIf="definition.body">
        {{ definition.body }}
      </p>

      <div
        class="historical-preview-field"
        *ngFor="let field of definition.fields">

        <label>
          {{ field.label || field.id }}

          <span *ngIf="field.required">*</span>
        </label>

        <!-- Text, email, mobile and date -->
        <input
          *ngIf="
            field.type === 'text' ||
            field.type === 'email' ||
            field.type === 'mobile' ||
            field.type === 'date'
          "
          [type]="
            field.type === 'mobile' ? 'tel' :
            field.type === 'date' ? 'text' :
            field.type
          "
          [placeholder]="field.placeholder || ''"
          disabled>

        <!-- Textarea -->
        <textarea
          *ngIf="field.type === 'textarea'"
          [placeholder]="field.placeholder || ''"
          disabled>
        </textarea>

        <!-- Dropdown -->
        <select
          *ngIf="field.type === 'dropdown'"
          disabled>

          <option>
            {{ field.placeholder || 'Select an option' }}
          </option>

          <option *ngFor="let option of field.options">
            {{ option }}
          </option>
        </select>

        <!-- Radio buttons -->
        <div
          *ngIf="field.type === 'radio'"
          class="historical-option">

          <label *ngFor="let option of field.options">
            <input type="radio" disabled>
            {{ option }}
          </label>
        </div>

        <!-- Checkbox -->
        <div
          *ngIf="
            field.type === 'checkbox' ||
            field.type === 'consent checkbox'
          "
          class="historical-option">

          <label>
            <input type="checkbox" disabled>

            {{ field.consentText || field.label }}
          </label>
        </div>

      </div>

      <button type="button" disabled class="historical-submit">
        {{ definition.ctaText || 'Submit' }}
      </button>

      <p *ngIf="definition.thankYouMessage">
        {{ definition.thankYouMessage }}
      </p>

    </div>

  </details>

</div>

    </div>

    <div *ngIf="deletedFormVersions.length === 0">
      No saved form versions found.
    </div>

    <div class="deleted-details-footer">

      <button
        type="button"
        class="secondary"
        (click)="closeDeletedDetails()">
        Close
      </button>

    </div>

  </div>
</div>

</div>
<!-- VERSION HISTORY POPUP -->
<div
  class="deleted-details-overlay"
  *ngIf="selectedVersionForm"
  (click)="closeVersionHistory()">

  <div
    class="deleted-details-modal"
    role="dialog"
    aria-modal="true"
    (click)="$event.stopPropagation()">

    <div class="deleted-details-header">
      <div>
        <h2>Version History</h2>
        <p>{{ selectedVersionForm.name }}</p>
      </div>

      <button
        type="button"
        class="modal-close"
        (click)="closeVersionHistory()">
        &times;
      </button>
    </div>

    <p class="muted">
      Total versions: {{ versionHistory.length }}
    </p>

<!-- VERSION COMPARISON SELECTORS -->
<div class="version-compare-controls">

  <h3>Compare Versions</h3>

  <div class="two-col">

    <label>
      First Version

      <select
        [(ngModel)]="selectedCompareVersionA"
        [ngModelOptions]="{ standalone: true }">

        <option [ngValue]="null">Select version</option>

        <option
          *ngFor="let version of versionHistory"
          [ngValue]="version.versionNumber">
          Version {{ version.versionNumber }}
        </option>

      </select>
    </label>

    <label>
      Second Version

      <select
        [(ngModel)]="selectedCompareVersionB"
        [ngModelOptions]="{ standalone: true }">

        <option [ngValue]="null">Select version</option>

        <option
          *ngFor="let version of versionHistory"
          [ngValue]="version.versionNumber">
          Version {{ version.versionNumber }}
        </option>

      </select>
    </label>

  </div>

  <button
    type="button"
    class="primary"
    [disabled]="
      selectedCompareVersionA === null ||
      selectedCompareVersionB === null ||
      selectedCompareVersionA === selectedCompareVersionB
    "
    (click)="compareVersions()">
    Compare Selected Versions
  </button>

</div>


<!-- VERSION COMPARISON RESULTS -->
<div
  class="version-comparison-results"
  *ngIf="comparisonResult as result">

  <h3>
    Version {{ result.versionA }} vs Version {{ result.versionB }}
  </h3>

  <!-- Change legend -->
  <div class="comparison-legend">
    <span class="comparison-status added">Added</span>
    <span class="comparison-status removed">Removed</span>
    <span class="comparison-status modified">Modified</span>
  </div>

  <!-- Campaign content changes -->
  <h4>Campaign Content Changes</h4>

  <div
    *ngFor="let change of result.contentChanges"
    class="comparison-change modified">

    <span class="comparison-status modified">Modified</span>
    <strong>{{ change.property }}</strong>

    <p>Previous: {{ change.before || 'Empty' }}</p>
    <p>New: {{ change.after || 'Empty' }}</p>
  </div>

  <p *ngIf="result.contentChanges.length === 0" class="muted">
    No campaign content changes.
  </p>

  <!-- Side by side form previews -->
  <h4>Visual Form Comparison</h4>

  <div class="comparison-preview-grid">

    <!-- Version A -->
    <div class="comparison-preview-column">

      <h4>Version {{ result.versionA }}</h4>

      <div class="historical-form-preview">

        <h2>{{ result.definitionA.heading || 'Untitled Form' }}</h2>

        <p>{{ result.definitionA.body }}</p>

        <div
          *ngFor="let field of result.definitionA.fields"
          class="historical-preview-field"
          [ngClass]="'comparison-field-' + getComparisonFieldStatus(field, 'A')">

          <span
            class="comparison-status"
            [ngClass]="getComparisonFieldStatus(field, 'A')"
            *ngIf="getComparisonFieldStatus(field, 'A') !== 'unchanged'">

            {{ getComparisonFieldStatus(field, 'A') | titlecase }}

          </span>

          <label>
            {{ field.label || field.id }}
            <span *ngIf="field.required">*</span>
          </label>

          <input
            *ngIf="['text','email','mobile','date'].includes(field.type)"
            [type]="
              field.type === 'mobile' ? 'tel' :
              field.type === 'date' ? 'text' :
              field.type
            "
            [placeholder]="field.placeholder || ''"
            disabled>

          <textarea
            *ngIf="field.type === 'textarea'"
            [placeholder]="field.placeholder || ''"
            disabled>
          </textarea>

          <select
            *ngIf="field.type === 'dropdown'"
            disabled>

            <option>
              {{ field.placeholder || 'Select an option' }}
            </option>

            <option *ngFor="let option of field.options">
              {{ option }}
            </option>
          </select>

          <div
            *ngIf="field.type === 'radio'"
            class="historical-option">

            <label *ngFor="let option of field.options">
              <input type="radio" disabled>
              {{ option }}
            </label>
          </div>

          <div
            *ngIf="
              field.type === 'checkbox' ||
              field.type === 'consent checkbox'
            "
            class="historical-option">

            <label>
              <input type="checkbox" disabled>
              {{ field.consentText || field.label }}
            </label>
          </div>

        </div>

        <button type="button" disabled class="historical-submit">
          {{ result.definitionA.ctaText || 'Submit' }}
        </button>

      </div>
    </div>

    <!-- Version B -->
    <div class="comparison-preview-column">

      <h4>Version {{ result.versionB }}</h4>

      <div class="historical-form-preview">

        <h2>{{ result.definitionB.heading || 'Untitled Form' }}</h2>

        <p>{{ result.definitionB.body }}</p>

        <div
          *ngFor="let field of result.definitionB.fields"
          class="historical-preview-field"
          [ngClass]="'comparison-field-' + getComparisonFieldStatus(field, 'B')">

          <span
            class="comparison-status"
            [ngClass]="getComparisonFieldStatus(field, 'B')"
            *ngIf="getComparisonFieldStatus(field, 'B') !== 'unchanged'">

            {{ getComparisonFieldStatus(field, 'B') | titlecase }}

          </span>

          <label>
            {{ field.label || field.id }}
            <span *ngIf="field.required">*</span>
          </label>

          <input
            *ngIf="['text','email','mobile','date'].includes(field.type)"
            [type]="
              field.type === 'mobile' ? 'tel' :
              field.type === 'date' ? 'text' :
              field.type
            "
            [placeholder]="field.placeholder || ''"
            disabled>

          <textarea
            *ngIf="field.type === 'textarea'"
            [placeholder]="field.placeholder || ''"
            disabled>
          </textarea>

          <select
            *ngIf="field.type === 'dropdown'"
            disabled>

            <option>
              {{ field.placeholder || 'Select an option' }}
            </option>

            <option *ngFor="let option of field.options">
              {{ option }}
            </option>
          </select>

          <div
            *ngIf="field.type === 'radio'"
            class="historical-option">

            <label *ngFor="let option of field.options">
              <input type="radio" disabled>
              {{ option }}
            </label>
          </div>

          <div
            *ngIf="
              field.type === 'checkbox' ||
              field.type === 'consent checkbox'
            "
            class="historical-option">

            <label>
              <input type="checkbox" disabled>
              {{ field.consentText || field.label }}
            </label>
          </div>

        </div>

        <button type="button" disabled class="historical-submit">
          {{ result.definitionB.ctaText || 'Submit' }}
        </button>

      </div>
    </div>

  </div>

</div>



    
<div
  class="deleted-version-card"
  *ngFor="let version of versionHistory">

  <h3>Version {{ version.versionNumber }}</h3>

  <p>
    Created: {{ version.createdAt | date:'medium' }}
  </p>

  <p>
    Creator ID: {{ version.createdBy }}
  </p>

  <details>
    <summary>View Form Preview</summary>

    <div
      class="historical-form-preview"
      *ngIf="version.definition as definition">

      <h2>{{ definition.heading || 'Untitled Form' }}</h2>

      <p *ngIf="definition.body">
        {{ definition.body }}
      </p>

      <div
        class="historical-preview-field"
        *ngFor="let field of definition.fields">

        <label>
          {{ field.label || field.id }}
          <span *ngIf="field.required">*</span>
        </label>

        <!-- Text, email, mobile and date -->
        <input
          *ngIf="
            field.type === 'text' ||
            field.type === 'email' ||
            field.type === 'mobile' ||
            field.type === 'date'
          "
          [type]="
            field.type === 'mobile' ? 'tel' :
            field.type === 'date' ? 'text' :
            field.type
          "
          [placeholder]="field.placeholder || ''"
          disabled>

        <!-- Textarea -->
        <textarea
          *ngIf="field.type === 'textarea'"
          [placeholder]="field.placeholder || ''"
          disabled>
        </textarea>

        <!-- Dropdown -->
        <select
          *ngIf="field.type === 'dropdown'"
          disabled>

          <option>
            {{ field.placeholder || 'Select an option' }}
          </option>

          <option *ngFor="let option of field.options">
            {{ option }}
          </option>
        </select>

        <!-- Radio buttons -->
        <div
          *ngIf="field.type === 'radio'"
          class="historical-option">

          <label *ngFor="let option of field.options">
            <input type="radio" disabled>
            {{ option }}
          </label>
        </div>

        <!-- Checkbox and consent -->
        <div
          *ngIf="
            field.type === 'checkbox' ||
            field.type === 'consent checkbox'
          "
          class="historical-option">

          <label>
            <input type="checkbox" disabled>
            {{ field.consentText || field.label }}
          </label>
        </div>

      </div>

      <button
        type="button"
        disabled
        class="historical-submit">

        {{ definition.ctaText || 'Submit' }}

      </button>

      <p *ngIf="definition.thankYouMessage">
        {{ definition.thankYouMessage }}
      </p>

    </div>
  </details>

</div>


    <div class="deleted-details-footer">
      <button
        type="button"
        class="secondary"
        (click)="closeVersionHistory()">
        Close
      </button>
    </div>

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
                <h2 class="builder-section-heading">Campaign details</h2>

                <div class="two-col">

                  <label>
                    Form name
                    <input formControlName="name" placeholder="Form Name">
                  </label>

                  <label>
                    Brand
                    <select formControlName="brand">
                      <option value="">Select Brand</option>
                      <option *ngFor="let brand of builderBrands" [value]="brand.name">
                        {{ brand.name }}
                      </option>
                    </select>
                  </label>

                  <label>
                    Market
                    <select formControlName="market">
                      <option value="">Select Market</option>
                      <option *ngFor="let market of builderMarkets" [value]="market.name">
                        {{ market.name }}
                      </option>
                    </select>
                  </label>

                  <label>
                    Campaign slug
                    <input
                      formControlName="campaignSlug"
                      placeholder="For eg: ix3-test-drive">
                  </label>

                </div>

                <!-- CAMPAIGN BANNER -->
                <h2 class="builder-section-heading">Campaign banner</h2>

                <div class="banner-upload-section">

                  <label>
                    Upload banner image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      (change)="onBannerSelected($event)"
                      [disabled]="bannerUploading">
                  </label>

                  <p class="muted">
                    Supported formats: JPG, PNG, WebP. Maximum file size: 5 MB.
                  </p>

                  <p class="muted" *ngIf="bannerUploading">
                    Uploading banner...
                  </p>

                  <div class="banner-preview" *ngIf="bannerImageUrl">
                    <img
                      [src]="getBannerImageSrc(bannerImageUrl)"
                      alt="Campaign banner preview">

                    <button
                      type="button"
                      class="danger"
                      (click)="removeBanner()">
                      Remove banner
                    </button>
                  </div>

                </div>
                <!-- FORM CONTENT -->
                <h2 class="builder-section-heading">Form content</h2>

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
                  class="field-row field-editor builder-field-card"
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
                <div class="actions builder-footer-actions">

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

                <div class="public-card admin-preview-card">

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
                  <button class="primary preview-submit-button" type="button" disabled>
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
<section class="analytics-page" *ngSwitchCase="'analytics'">

  <p class="eyebrow">PERFORMANCE</p>
  <h1>Analytics Dashboard</h1>
  <p class="muted">
    Overview of campaign and submission performance.
  </p>

  <div class="panel" *ngIf="analyticsBusy">
    Loading analytics data...
  </div>

  <div class="error" *ngIf="error">
    {{ error }}
  </div>

  <ng-container *ngIf="!analyticsBusy && analyticsOverview as stats">

    <!-- OVERVIEW CARDS -->

    <!-- DATE FILTER START -->
    <div class="analytics-filter">
      <div class="analytics-filter-heading">
        <h2>Filter Analytics</h2>
        <p>Select a date range to update both charts.</p>
      </div>

      <div class="analytics-filter-controls">
        <select
          [(ngModel)]="analyticsDateRange"
          (change)="onAnalyticsDateRangeChange()"
          [disabled]="analyticsBusy"
        >
          <option value="1">Today</option>
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="90">Last 90 Days</option>
          <option value="custom">Custom Range</option>
        </select>
      </div>

      <div
        class="analytics-custom-range"
        *ngIf="analyticsDateRange === 'custom'"
      >
        <div>
          <label for="analyticsStartDate">Start Date</label>
          <input
            id="analyticsStartDate"
            type="date"
            [(ngModel)]="analyticsCustomStartDate"
            [max]="analyticsCustomEndDate || undefined"
          />
        </div>

        <div>
          <label for="analyticsEndDate">End Date</label>
          <input
            id="analyticsEndDate"
            type="date"
            [(ngModel)]="analyticsCustomEndDate"
            [min]="analyticsCustomStartDate || undefined"
            [max]="formatAnalyticsDateForInput()"
          />
        </div>

        <button
          type="button"
          (click)="applyCustomAnalyticsDateRange()"
          [disabled]="analyticsBusy"
        >
          Apply Filter
        </button>
      </div>

      <p class="analytics-date-error" *ngIf="analyticsDateError">
        {{ analyticsDateError }}
      </p>
    </div>
    <!-- DATE FILTER END -->

      <div class="analytics-grid">

      <div class="panel analytics-card">
        <p class="muted">Total Campaigns</p>
        <h2>{{ stats.totalCampaigns }}</h2>
      </div>

      <div class="panel analytics-card">
        <p class="muted">Published Campaigns</p>
        <h2>{{ stats.publishedCampaigns }}</h2>
      </div>

      <div class="panel analytics-card">
        <p class="muted">Draft Campaigns</p>
        <h2>{{ stats.draftCampaigns }}</h2>
      </div>

      <div class="panel analytics-card">
        <p class="muted">Archived Campaigns</p>
        <h2>{{ stats.archivedCampaigns }}</h2>
      </div>

      <div class="panel analytics-card">
        <p class="muted">Total Submissions</p>
        <h2>{{ stats.totalSubmissions }}</h2>
      </div>

    </div>

    <!-- SUBMISSION TREND -->
    <div class="panel analytics-chart-panel">
      <h2>Submission Trend</h2>
      <p class="muted">Daily submissions for the selected date range</p>

      <div class="analytics-empty"
           *ngIf="analyticsTrend.length === 0">
        No submissions recorded in the last 30 days.
      </div>

      <div class="trend-chart" *ngIf="analyticsTrend.length > 0">

        <div class="trend-y-axis">
          <span>{{ getTrendMax() }}</span>
          <span>{{ getTrendMax() / 2 | number:'1.0-0' }}</span>
          <span>0</span>
        </div>

        <div class="trend-bars">
          <div class="trend-bar-item"
               *ngFor="let item of analyticsTrend">

            <div class="trend-bar-track">
              <div class="trend-bar"
                   [style.height.%]="getTrendBarHeight(item.count)"
                   [title]="item.count + ' submissions'">
              </div>
            </div>

            <span class="trend-value">{{ item.count }}</span>
            <span class="trend-date">
              {{ item.date | date:'dd MMM' }}
            </span>

          </div>
        </div>

      </div>
    </div>

    <!-- CAMPAIGN PERFORMANCE -->
    <div class="panel analytics-chart-panel">
      <h2>Campaign Performance</h2>
      <p class="muted">Submissions received by each campaign</p>

      <div class="analytics-empty"
           *ngIf="analyticsCampaigns.length === 0">
        No campaign data available.
      </div>

      <div class="campaign-performance-list"
           *ngIf="analyticsCampaigns.length > 0">

        <div class="campaign-performance-item"
             *ngFor="let campaign of analyticsCampaigns">

          <div class="campaign-performance-info">
            <strong>{{ campaign.campaignName }}</strong>

            <span *ngIf="campaign.campaignDeleted"
                  class="deleted-badge">
              Deleted
            </span>

            <span class="muted">
              {{ campaign.submissionCount }} submissions
            </span>
          </div>

          <div class="campaign-performance-track">
            <div class="campaign-performance-bar"
                 [style.width.%]="getCampaignBarWidth(campaign.submissionCount)">
            </div>
          </div>

        </div>

      </div>
    </div>


    <!-- UTM PERFORMANCE -->
    <div class="panel analytics-chart-panel utm-analytics-panel">
      <h2>UTM Performance</h2>
      <p class="muted">
        Understand where your campaign submissions are coming from.
      </p>

      <!-- UTM SUMMARY -->
      <div class="analytics-grid utm-summary-grid">
        <div class="panel analytics-card">
          <p class="muted">Tracked Submissions</p>
          <h2>{{ analyticsUtmTotalSubmissions }}</h2>
        </div>

        <div class="panel analytics-card">
          <p class="muted">Unique Traffic Sources</p>
          <h2>{{ analyticsUtmUniqueSources }}</h2>
        </div>
      </div>

      <!-- UTM BREAKDOWN -->
      <div class="utm-breakdown-grid">

        <!-- TRAFFIC SOURCES -->
        <div class="utm-breakdown-card">
          <h3>Traffic Sources</h3>
          <p class="muted">Submissions by source</p>

          <div class="analytics-empty"
               *ngIf="analyticsUtmSources.length === 0">
            No traffic source data available.
          </div>

          <div class="utm-performance-list"
            *ngIf="analyticsUtmSources.length > 0">
              <div class="utm-performance-item"
                *ngFor="let item of analyticsUtmSources">

              <div class="utm-performance-info">
                <strong>{{ item.source }}</strong>
                <span>{{ item.submissionCount }}</span>
              </div>

              <div class="utm-performance-track">
                <div class="utm-performance-bar"
                    [style.width.%]="getUtmBarWidth(item.submissionCount, 'source')">
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- MEDIUM PERFORMANCE -->
        <div class="utm-breakdown-card">
          <h3>Traffic Mediums</h3>
          <p class="muted">Submissions by medium</p>

          <div class="analytics-empty"
               *ngIf="analyticsUtmMediums.length === 0">
            No traffic medium data available.
          </div>

          <div class="utm-performance-list"
               *ngIf="analyticsUtmMediums.length > 0">
            <div class="utm-performance-item"
              *ngFor="let item of analyticsUtmMediums">

            <div class="utm-performance-info">
              <strong>{{ item.medium }}</strong>
              <span>{{ item.submissionCount }}</span>
            </div>

            <div class="utm-performance-track">
              <div class="utm-performance-bar"
                  [style.width.%]="getUtmBarWidth(item.submissionCount, 'medium')">
              </div>
            </div>

          </div>
          </div>
        </div>

        <!-- UTM CAMPAIGNS -->
        <div class="utm-breakdown-card">
          <h3>UTM Campaigns</h3>
          <p class="muted">Submissions by marketing campaign</p>

          <div class="analytics-empty"
               *ngIf="analyticsUtmCampaigns.length === 0">
            No UTM campaign data available.
          </div>

          <div class="utm-performance-list"
               *ngIf="analyticsUtmCampaigns.length > 0">
                <div class="utm-performance-item"
                *ngFor="let item of analyticsUtmCampaigns">

              <div class="utm-performance-info">
                <strong>{{ item.campaign }}</strong>
                <span>{{ item.submissionCount }}</span>
              </div>

              <div class="utm-performance-track">
                <div class="utm-performance-bar"
                    [style.width.%]="getUtmBarWidth(item.submissionCount, 'campaign')">
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>

  </ng-container>

</section>


<!-- SUBMISSIONS PAGE -->
<section class="submission-page" *ngSwitchCase="'submissions'">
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
    <!-- CAMPAIGN STATUS FILTER -->
    <select
      aria-label="Filter submissions by status"
      [(ngModel)]="selectedSubmissionStatus">

      <option value="all">All statuses</option>
      <option value="active">Active campaigns</option>
      <option value="deleted">Deleted campaigns</option>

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
      selectedSubmissionStatus = 'all';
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
  <div class="panel submission-summary-card">
    <div>
      <p class="muted">Total submissions</p>
      <h2>{{ submissions.length }}</h2>
      <small>Responses received across all campaigns</small>
    </div>
    <div class="submission-summary-icon">▤</div>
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
    class="panel submission-results-panel"
  *ngIf="!submissionsBusy && filteredSubmissions.length > 0"
  >

    <div class="table-responsive">

      <table class="submissions-table">

        <thead>
          <tr>
            <th>Campaign</th>
            <th>Submitted date and time</th>
            <th>Version</th>
            <th>UTM Tracking</th>
            <th>Submission details</th>
          </tr>
        </thead>

        <tbody>

          <tr *ngFor="let item of filteredSubmissions">

            <td>
              <strong>{{ item.campaignName }}</strong>

              <span
              *ngIf="item.campaignDeleted"
                class="deleted-badge">
                Deleted
              </span>
            </td>

            <td>
              {{ item.createdAt | date:'medium' }}
            </td>

            <td>
              Version {{ item.formVersion }}
            </td>

            <td class="utm-details-cell">
              <div *ngIf="item.utm && (
                item.utm['utm_source'] ||
                item.utm['utm_medium'] ||
                item.utm['utm_campaign'] ||
                item.utm['utm_term'] ||
                item.utm['utm_content']
              )">
                <small *ngIf="item.utm['utm_source']">
                  <strong>Source:</strong> {{ item.utm['utm_source'] }}
                </small>

                <small *ngIf="item.utm['utm_medium']">
                  <strong>Medium:</strong> {{ item.utm['utm_medium'] }}
                </small>

                <small *ngIf="item.utm['utm_campaign']">
                  <strong>Campaign:</strong> {{ item.utm['utm_campaign'] }}
                </small>

                <small *ngIf="item.utm['utm_term']">
                  <strong>Term:</strong> {{ item.utm['utm_term'] }}
                </small>

                <small *ngIf="item.utm['utm_content']">
                  <strong>Content:</strong> {{ item.utm['utm_content'] }}
                </small>
              </div>

              <span
                *ngIf="!item.utm || !(
                  item.utm['utm_source'] ||
                  item.utm['utm_medium'] ||
                  item.utm['utm_campaign'] ||
                  item.utm['utm_term'] ||
                  item.utm['utm_content']
                )">
                —
              </span>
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
        <h2 id="submission-modal-title">Submission Details</h2>
        <p class="muted">
          {{ item.campaignName }}

          <span
          *ngIf="item.campaignDeleted"
          class="deleted-badge">
          Deleted
          </span>
        </p>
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



<!-- READ-ONLY HISTORICAL FORM PREVIEW -->
<div class="submitted-form-config">
  <h3>Original Submitted Form</h3>

  <p class="muted">
    Historical version: Version {{ item.formVersion }}
  </p>

  <div *ngIf="item.definition as definition; else noDefinition"
       class="historical-form-preview">

    <h2>{{ definition.heading }}</h2>
    <p *ngIf="definition.body">{{ definition.body }}</p>

    <div *ngFor="let field of definition.fields"
         class="historical-preview-field">

      <label>
        {{ field.label }}
        <span *ngIf="field.required">*</span>
      </label>

      <ng-container [ngSwitch]="field.type">

        <input
          *ngSwitchCase="'text'"
          type="text"
          [placeholder]="field.placeholder || ''"
          disabled>

        <input
          *ngSwitchCase="'email'"
          type="email"
          [placeholder]="field.placeholder || ''"
          disabled>

        <input
          *ngSwitchCase="'mobile'"
          type="tel"
          [placeholder]="field.placeholder || ''"
          disabled>

        <input
          *ngSwitchCase="'date'"
          type="date"
          disabled>

        <textarea
          *ngSwitchCase="'textarea'"
          [placeholder]="field.placeholder || ''"
          disabled>
        </textarea>

        <div *ngSwitchCase="'dropdown'">
          <select disabled>
            <option>Select an option</option>
            <option *ngFor="let option of field.options">
              {{ option }}
            </option>
          </select>
        </div>

        <div *ngSwitchCase="'radio'">
          <label *ngFor="let option of field.options"
                 class="historical-option">
            <input type="radio" disabled>
            {{ option }}
          </label>
        </div>

        <div *ngSwitchCase="'checkbox'">
          <label *ngFor="let option of field.options"
                 class="historical-option">
            <input type="checkbox" disabled>
            {{ option }}
          </label>
        </div>

        <div *ngSwitchCase="'consent checkbox'">
          <label class="historical-option">
            <input type="checkbox" disabled>
            {{ field.consentText || field.label }}
          </label>
        </div>

        <p *ngSwitchDefault class="muted">
          Field type: {{ field.type }}
        </p>

      </ng-container>
    </div>

    <button type="button" disabled class="historical-submit">
      {{ definition.ctaText || 'Submit' }}
    </button>

    <p *ngIf="definition.thankYouMessage" class="muted">
      Thank-you message: {{ definition.thankYouMessage }}
    </p>

  </div>

  <ng-template #noDefinition>
    <p class="muted">
      Historical form configuration is not available.
    </p>
  </ng-template>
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


<!-- BRAND AND MARKET MANAGEMENT -->
<section class="options-page" *ngSwitchCase="'options'">

  <div class="page-head">
    <div>
      <p class="eyebrow">CONFIGURATION</p>
      <h1>Brand & Market Management</h1>
      <p class="muted">
        Manage the Brands and Markets available when creating campaigns.
      </p>
    </div>
  </div>

  <!-- ADMIN ACCESS -->
  <ng-container *ngIf="user?.role === 'Admin'; else optionsAccessDenied">

    <div class="notice">
      <strong>Important:</strong>
      Options already used by campaigns cannot be renamed.
      Deactivate options instead of deleting them.
    </div>

    <p class="error" *ngIf="error">{{ error }}</p>
    <p class="success" *ngIf="message">{{ message }}</p>

    <div class="panel" *ngIf="optionLoading">
      Loading Brand and Market options...
    </div>

    <ng-container *ngIf="!optionLoading">

      <!-- BRAND MANAGEMENT -->
      <div class="panel options-management-card">

        <div class="section-heading">
          <div>
            <h2>Brands</h2>
            <p>Manage available vehicle brands.</p>
          </div>
        </div>

        <div class="toolbar">
          <input
            type="text"
            placeholder="Enter new brand name"
            aria-label="New brand name"
            [(ngModel)]="newBrandName">

          <button
            type="button"
            class="primary"
            (click)="addOption('brands')"
            [disabled]="optionSaving || !newBrandName.trim()">
            + Add Brand
          </button>
        </div>

        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Brand Name</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr *ngFor="let brand of brands">

                <td>
                  <ng-container
                    *ngIf="
                      editingOptionType === 'brands' &&
                      editingOptionId === brand.id;
                      else brandNameDisplay
                    ">
                    <input
                      type="text"
                      [(ngModel)]="editingOptionName"
                      aria-label="Edit brand name">
                  </ng-container>

                  <ng-template #brandNameDisplay>
                    <strong>{{ brand.name }}</strong>
                  </ng-template>
                </td>

                <td>
                  <span
                    [class.deleted-badge]="brand.isActive !== 1">
                    {{ brand.isActive === 1 ? 'Active' : 'Inactive' }}
                  </span>
                </td>

                <td>
                  <ng-container
                    *ngIf="
                      editingOptionType === 'brands' &&
                      editingOptionId === brand.id;
                      else brandActions
                    ">
                    <button
                      type="button"
                      class="secondary"
                      (click)="saveOptionEdit()"
                      [disabled]="optionSaving">
                      Save
                    </button>

                    <button
                      type="button"
                      class="secondary"
                      (click)="cancelEditOption()">
                      Cancel
                    </button>
                  </ng-container>

                  <ng-template #brandActions>
                    <button
                      type="button"
                      class="secondary"
                      (click)="startEditOption('brands', brand)"
                      [disabled]="optionSaving">
                      Edit
                    </button>

                    <button
                      type="button"
                      class="secondary"
                      (click)="toggleOptionStatus('brands', brand)"
                      [disabled]="optionSaving">
                      {{ brand.isActive === 1 ? 'Deactivate' : 'Activate' }}
                    </button>
                  </ng-template>
                </td>

              </tr>

              <tr *ngIf="brands.length === 0">
                <td colspan="3">No brands available.</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

      <!-- MARKET MANAGEMENT -->
      <div class="panel options-management-card">

        <div class="section-heading">
          <div>
            <h2>Markets</h2>
            <p>Manage the countries and markets available for campaigns.</p>
          </div>
        </div>

        <div class="toolbar">
          <input
            type="text"
            placeholder="Enter new market name"
            aria-label="New market name"
            [(ngModel)]="newMarketName">

          <button
            type="button"
            class="primary"
            (click)="addOption('markets')"
            [disabled]="optionSaving || !newMarketName.trim()">
            + Add Market
          </button>
        </div>

        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Market Name</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr *ngFor="let market of markets">

                <td>
                  <ng-container
                    *ngIf="
                      editingOptionType === 'markets' &&
                      editingOptionId === market.id;
                      else marketNameDisplay
                    ">
                    <input
                      type="text"
                      [(ngModel)]="editingOptionName"
                      aria-label="Edit market name">
                  </ng-container>

                  <ng-template #marketNameDisplay>
                    <strong>{{ market.name }}</strong>
                  </ng-template>
                </td>

                <td>
                  <span
                    [class.deleted-badge]="market.isActive !== 1">
                    {{ market.isActive === 1 ? 'Active' : 'Inactive' }}
                  </span>
                </td>

                <td>
                  <ng-container
                    *ngIf="
                      editingOptionType === 'markets' &&
                      editingOptionId === market.id;
                      else marketActions
                    ">
                    <button
                      type="button"
                      class="secondary"
                      (click)="saveOptionEdit()"
                      [disabled]="optionSaving">
                      Save
                    </button>

                    <button
                      type="button"
                      class="secondary"
                      (click)="cancelEditOption()">
                      Cancel
                    </button>
                  </ng-container>

                  <ng-template #marketActions>
                    <button
                      type="button"
                      class="secondary"
                      (click)="startEditOption('markets', market)"
                      [disabled]="optionSaving">
                      Edit
                    </button>

                    <button
                      type="button"
                      class="secondary"
                      (click)="toggleOptionStatus('markets', market)"
                      [disabled]="optionSaving">
                      {{ market.isActive === 1 ? 'Deactivate' : 'Activate' }}
                    </button>
                  </ng-template>
                </td>

              </tr>

              <tr *ngIf="markets.length === 0">
                <td colspan="3">No markets available.</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

    </ng-container>

  </ng-container>

  <ng-template #optionsAccessDenied>
    <div class="panel">
      <h2>Admin access required</h2>
      <p class="muted">
        Only administrators can manage Brand and Market options.
      </p>
    </div>
  </ng-template>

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


get topbarTitle(): string {
  switch (this.page) {
    case 'dashboard':
      return 'Dashboard';

    case 'forms':
      return 'Campaign Management';

    case 'builder':
      return this.formId ? 'Edit Campaign' : 'Create Campaign';

    case 'analytics':
      return 'Analytics';

    case 'submissions':
      return 'Submissions';

    case 'options':
      return 'Brand & Market Options';

    default:
      return 'Form Dashboard';
  }
}


  // BRAND AND MARKET MANAGEMENT

  brands: Array<{
    id: string;
    name: string;
    isActive: number;
  }> = [];

  markets: Array<{
    id: string;
    name: string;
    isActive: number;
  }> = [];

  optionLoading = false;
  optionSaving = false;

  newBrandName = '';
  newMarketName = '';

  editingOptionType: 'brands' | 'markets' | null = null;
  editingOptionId = '';
  editingOptionName = '';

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
    campaignDeleted?: boolean;
  }> = [];

  get recentCampaigns(): FormSummary[] {
    return [...this.forms]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime()
      )
      .slice(0, 5);
  }

  get monthlyCampaignTrend(): { month: string; count: number }[] {
    const now = new Date();

    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (5 - index),
        1
      );

      return {
        year: date.getFullYear(),
        monthIndex: date.getMonth(),
        month: date.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit'
        }),
        count: 0
      };
    });

    const campaigns = [
      ...this.forms,
      ...(this.archivedForms || [])
    ];

    campaigns.forEach(campaign => {
      if (!campaign.createdAt) {
        return;
      }

      const createdDate = new Date(campaign.createdAt);

      if (Number.isNaN(createdDate.getTime())) {
        return;
      }

      const matchingMonth = months.find(
        month =>
          month.year === createdDate.getFullYear() &&
          month.monthIndex === createdDate.getMonth()
      );

      if (matchingMonth) {
        matchingMonth.count++;
      }
    });

    return months.map(({ month, count }) => ({ month, count }));
  }

get maxMonthlyCampaignCount(): number {
  return Math.max(
    1,
    ...this.monthlyCampaignTrend.map(item => item.count)
  );
}

get hasMonthlyCampaignData(): boolean {
  return this.monthlyCampaignTrend.some(item => item.count > 0);
}

get dashboardTotalCampaigns(): number {
  return this.forms.length + this.archivedForms.length;
}

get dashboardDraftCount(): number {
  return this.countByStatus('draft');
}

get dashboardPublishedCount(): number {
  return this.countByStatus('published');
}

get dashboardArchivedCount(): number {
  return this.archivedForms.length;
}

  deletedForms: FormSummary[] = [];
  archivedForms: FormSummary[] = [];
  archivingFormId = '';
  restoringArchivedFormId = '';
  restoringFormId: string | null = null;
  selectedDeletedForm: any = null;
  deletedFormVersions: any[] = [];
  loadingDeletedDetails = false;
  selectedVersionForm: any = null;
  versionHistory: any[] = [];
  loadingVersionHistory = false;
  selectedCompareVersionA: number | null = null;
  selectedCompareVersionB: number | null = null;
  comparisonResult: any = null;

  submissionsBusy = false;
    submissionCampaigns: Array<{
    id: string;
    name: string;
  }> = [];
  publicForm?: FormSummary;

  // Analytics Dashboard
  analyticsBusy = false;
  analyticsOverview: {
  totalCampaigns: number;
  publishedCampaigns: number;
  draftCampaigns: number;
  archivedCampaigns: number;
  totalSubmissions: number;
} | null = null;

  analyticsTrend: Array<{
    date: string;
    count: number;
  }> = [];

  analyticsCampaigns: Array<{
    campaignId: string;
    campaignName: string;
    campaignStatus: string;
    campaignDeleted: boolean;
    submissionCount: number;
  }> = [];

    // UTM Analytics
  analyticsUtmTotalSubmissions = 0;
  analyticsUtmUniqueSources = 0;

  analyticsUtmSources: Array<{
    source: string;
    submissionCount: number;
  }> = [];

  analyticsUtmMediums: Array<{
    medium: string;
    submissionCount: number;
  }> = [];

  analyticsUtmCampaigns: Array<{
    campaign: string;
    submissionCount: number;
  }> = [];

  analyticsDateRange = '30';
  analyticsCustomStartDate = '';
  analyticsCustomEndDate = '';
  analyticsDateError = '';
  // INDIVIDUAL SUBMISSION DETAILS
  selectedSubmission: any = null;

  // CAMPAIGN DASHBOARD SEARCH
  search = '';
  status = '';

  // SUBMISSIONS FILTERS
  submissionSearch = '';
  selectedCampaign = '';
  selectedSubmissionStatus = 'all';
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

  // Campaign banner
  bannerImageUrl = '';
  bannerUploading = false;

  getBannerImageSrc(url: string | null | undefined): string {
    if (!url) {
      return '';
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }

    const backendBaseUrl = environment.apiBaseUrl.replace(/\/api\/?$/, '');
    return `${backendBaseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  publicFormGroup: FormGroup = this.fb.group({});


  ngOnInit(): void {

    this.page = this.route.snapshot.data['page'] || 'forms';
    this.formId = this.route.snapshot.paramMap.get('formId') || '';

    // Verify an existing backend session on the login page.
    if (this.page === 'login') {

      this.auth.checkSession().subscribe(user => {

        this.user = user;

        if (user) {
          this.router.navigateByUrl('/admin/dashboard');
        }

      });

      return;
    }

    // Protected routes are checked by authGuard.
    this.user = this.auth.getCurrentUser();

    if (this.page === 'forms' || this.page === 'dashboard') {
      this.loadForms();
    }

    if (this.page === 'submissions') {
      this.loadSubmissions();
    }

    if (this.page === 'analytics') {
      this.loadAnalytics();
    }

    if (this.page === 'options' || this.page === 'builder') {
      this.loadOptions();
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

  // LOAD BRAND AND MARKET OPTIONS
  loadOptions(): void {
    this.optionLoading = true;
    this.error = '';

    this.api.getOptions().subscribe({
      next: response => {
        this.brands = response.brands || [];
        this.markets = response.markets || [];
        this.optionLoading = false;
      },
      error: err => {
        this.error = this.apiMessage(err);
        this.optionLoading = false;
      }
    });
    
  }


// ACTIVE OPTIONS FOR THE CAMPAIGN BUILDER
get builderBrands() {
  const selectedBrand = this.builderForm.get('brand')?.value;

  return this.brands.filter(
    brand => brand.isActive === 1 || brand.name === selectedBrand
  );
}

get builderMarkets() {
  const selectedMarket = this.builderForm.get('market')?.value;

  return this.markets.filter(
    market => market.isActive === 1 || market.name === selectedMarket
  );
}


  // ADD A BRAND OR MARKET
  addOption(type: 'brands' | 'markets'): void {
    const name = (
      type === 'brands' ? this.newBrandName : this.newMarketName
    ).trim();

    if (!name) {
      this.error = 'Please enter a name.';
      return;
    }

    this.optionSaving = true;
    this.error = '';
    this.message = '';

    this.api.createOption(type, name).subscribe({
      next: response => {
        if (type === 'brands') {
          this.newBrandName = '';
        } else {
          this.newMarketName = '';
        }

        this.message = response.message || 'Option added successfully.';
        this.optionSaving = false;
        this.loadOptions();
      },
      error: err => {
        this.error = this.apiMessage(err);
        this.optionSaving = false;
      }
    });
  }

  // START EDITING AN OPTION
  startEditOption(
    type: 'brands' | 'markets',
    option: { id: string; name: string }
  ): void {
    this.editingOptionType = type;
    this.editingOptionId = option.id;
    this.editingOptionName = option.name;
    this.error = '';
    this.message = '';
  }

  // CANCEL OPTION EDITING
  cancelEditOption(): void {
    this.editingOptionType = null;
    this.editingOptionId = '';
    this.editingOptionName = '';
  }

  // SAVE OPTION CHANGES
  saveOptionEdit(): void {
    if (!this.editingOptionType || !this.editingOptionId) {
      return;
    }

    const name = this.editingOptionName.trim();

    if (!name) {
      this.error = 'Please enter a name.';
      return;
    }

    this.optionSaving = true;
    this.error = '';
    this.message = '';

    this.api.updateOption(
      this.editingOptionType,
      this.editingOptionId,
      name
    ).subscribe({
      next: response => {
        this.message = response.message || 'Option updated successfully.';
        this.optionSaving = false;
        this.cancelEditOption();
        this.loadOptions();
      },
      error: err => {
        this.error = this.apiMessage(err);
        this.optionSaving = false;
      }
    });
  }

  // ACTIVATE OR DEACTIVATE AN OPTION
  toggleOptionStatus(
    type: 'brands' | 'markets',
    option: { id: string; isActive: number }
  ): void {
    const newStatus = option.isActive !== 1;

    this.optionSaving = true;
    this.error = '';
    this.message = '';

    this.api.updateOptionStatus(
      type,
      option.id,
      newStatus
    ).subscribe({
      next: response => {
        this.message = response.message || 'Option status updated.';
        this.optionSaving = false;
        this.loadOptions();
      },
      error: err => {
        this.error = this.apiMessage(err);
        this.optionSaving = false;
      }
    });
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
  
// FILTER SUBMISSIONS
get filteredSubmissions() {

  const searchTerm = this.submissionSearch.trim().toLowerCase();

  return this.submissions.filter(item => {

    // CAMPAIGN FILTER
    const matchesCampaign =
      !this.selectedCampaign ||
      item.formId === this.selectedCampaign;

    // STATUS FILTER
    const matchesStatus =
      this.selectedSubmissionStatus === 'all' ||
      (this.selectedSubmissionStatus === 'active' && !item.campaignDeleted) ||
      (this.selectedSubmissionStatus === 'deleted' && item.campaignDeleted === true);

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
      matchesStatus &&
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
    'UTM Source',
    'UTM Medium',
    'UTM Campaign',
    'UTM Term',
    'UTM Content',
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
      item.utm?.['utm_source'] || '',
      item.utm?.['utm_medium'] || '',
      item.utm?.['utm_campaign'] || '',
      item.utm?.['utm_term'] || '',
      item.utm?.['utm_content'] || '',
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


private getPublicUrl(form: FormSummary): string {
  return `${window.location.origin}/forms/` +
    `${encodeURIComponent(form.brandMarketSlug)}/` +
    `${encodeURIComponent(form.campaignSlug)}`;
}

openPublicUrl(form: FormSummary): void {
  if (form.status !== 'published') {
    return;
  }

  const publicUrl = this.getPublicUrl(form);
  window.open(publicUrl, '_blank', 'noopener,noreferrer');
}

copyPublicUrl(form: FormSummary): void {
  if (form.status !== 'published') {
    return;
  }

  const publicUrl = this.getPublicUrl(form);

  navigator.clipboard.writeText(publicUrl)
    .then(() => {
      alert('Public URL copied successfully!');
    })
    .catch(error => {
      console.error('Copy public URL error:', error);
      alert('Unable to copy the URL. Please try again.');
    });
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

// RESTORE DELETED CAMPAIGN
restoreCampaign(form: FormSummary): void {

  if (!this.isAdmin) {
    this.error = 'Only Admin users can restore campaigns.';
    return;
  }

  if (this.restoringFormId) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to restore "${form.name}"?`
  );

  if (!confirmed) {
    return;
  }

  this.restoringFormId = form.id;
  this.error = '';
  this.message = '';

  this.api.restoreForm(form.id).subscribe({

    next: response => {

      this.message =
        response.message || 'Campaign restored successfully.';

      this.restoringFormId = null;

      // Refresh active and deleted campaign lists.
      this.loadForms();
      this.loadDeletedForms();

    },

    error: err => {
      this.error = this.apiMessage(err);
      this.restoringFormId = null;
    }

  });
}


archiveCampaign(form: FormSummary): void {
  if (!this.isAdmin) {
    return;
  }

  const confirmed = confirm(
    `Are you sure you want to archive "${form.name}"?`
  );

  if (!confirmed) return;

  this.archivingFormId = form.id;

  this.api.archiveForm(form.id).subscribe({
    next: () => {
      alert('Campaign archived successfully.');
      this.archivingFormId = '';
      this.loadForms();
    },
    error: (err) => {
      console.error('Archive campaign error:', err);
      alert(err.error?.message || 'Unable to archive campaign.');
      this.archivingFormId = '';
    }
  });
}

restoreArchivedCampaign(form: FormSummary): void {
  if (!this.isAdmin) {
    return;
  }

  const confirmed = confirm(
    `Restore "${form.name}" as a draft campaign?`
  );

  if (!confirmed) return;

  this.restoringArchivedFormId = form.id;

  this.api.unarchiveForm(form.id).subscribe({
    next: () => {
      alert('Campaign restored successfully as draft.');
      this.restoringArchivedFormId = '';
      this.loadForms();
    },
    error: (err) => {
      console.error('Restore archived campaign error:', err);
      alert(err.error?.message || 'Unable to restore campaign.');
      this.restoringArchivedFormId = '';
    }
  });
}

// VIEW DELETED CAMPAIGN DETAILS
viewDeletedCampaign(form: FormSummary): void {
  this.loadingDeletedDetails = true;
  this.selectedDeletedForm = null;
  this.deletedFormVersions = [];
  this.error = '';

  this.api.deletedFormDetails(form.id).subscribe({
    next: response => {
      this.selectedDeletedForm = response.form;
      this.deletedFormVersions = response.versions || [];
      this.loadingDeletedDetails = false;
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.loadingDeletedDetails = false;
    }
  });
}



viewVersionHistory(form: FormSummary): void {

  // Reset previous comparison
  this.selectedCompareVersionA = null;
  this.selectedCompareVersionB = null;
  this.comparisonResult = null;

  this.loadingVersionHistory = true;
  this.selectedVersionForm = null;
  this.versionHistory = [];
  this.error = '';

  this.api.getFormVersions(form.id).subscribe({
    next: response => {
      this.selectedVersionForm = response.form;
      this.versionHistory = response.versions || [];
      this.loadingVersionHistory = false;
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.loadingVersionHistory = false;
    }
  });
}


closeVersionHistory(): void {
  this.selectedVersionForm = null;
  this.versionHistory = [];
}

compareVersions(): void {
  const versionA = this.versionHistory.find(
    v => Number(v.versionNumber) === Number(this.selectedCompareVersionA)
  );

  const versionB = this.versionHistory.find(
    v => Number(v.versionNumber) === Number(this.selectedCompareVersionB)
  );

  if (!versionA || !versionB) {
    this.comparisonResult = null;
    return;
  }

  const getDefinition = (version: any): any => {
    if (typeof version.definition === 'string') {
      try {
        return JSON.parse(version.definition);
      } catch {
        return {};
      }
    }

    return version.definition || {};
  };

  const definitionA = getDefinition(versionA);
  const definitionB = getDefinition(versionB);

  // Compare campaign content
  const contentProperties = [
    'heading',
    'body',
    'ctaText',
    'thankYouMessage'
  ];

  const contentChanges = contentProperties
    .filter(key =>
      JSON.stringify(definitionA[key] ?? '') !==
      JSON.stringify(definitionB[key] ?? '')
    )
    .map(key => ({
      property: key,
      before: definitionA[key] ?? '',
      after: definitionB[key] ?? ''
    }));

  // Compare form fields using their IDs
  const fieldsA = Array.isArray(definitionA.fields)
    ? definitionA.fields
    : [];

  const fieldsB = Array.isArray(definitionB.fields)
    ? definitionB.fields
    : [];

  const fieldsAById = new Map(
    fieldsA.map((field: any) => [field.id, field])
  );

  const fieldsBById = new Map(
    fieldsB.map((field: any) => [field.id, field])
  );

  const fieldChanges: any[] = [];

  // Added or modified fields
  fieldsB.forEach((fieldB: any) => {
    const fieldA: any = fieldsAById.get(fieldB.id);

    if (!fieldA) {
      fieldChanges.push({
        status: 'added',
        label: fieldB.label || fieldB.id,
        field: fieldB,
        changes: []
      });
      return;
    }

    const changedProperties = Array.from(
      new Set([
        ...Object.keys(fieldA),
        ...Object.keys(fieldB)
      ])
    )
      .filter(key =>
        JSON.stringify(fieldA[key] ?? null) !==
        JSON.stringify(fieldB[key] ?? null)
      )
      .map(key => ({
        property: key,
        before: fieldA[key] ?? '',
        after: fieldB[key] ?? ''
      }));

    if (changedProperties.length > 0) {
      fieldChanges.push({
        status: 'modified',
        label: fieldB.label || fieldB.id,
        field: fieldB,
        changes: changedProperties
      });
    }
  });

  // Removed fields
  fieldsA.forEach((fieldA: any) => {
    if (!fieldsBById.has(fieldA.id)) {
      fieldChanges.push({
        status: 'removed',
        label: fieldA.label || fieldA.id,
        field: fieldA,
        changes: []
      });
    }
  });

  this.comparisonResult = {
    versionA: versionA.versionNumber,
    versionB: versionB.versionNumber,
    definitionA,
    definitionB,
    contentChanges,
    fieldChanges
  };
}
getComparisonFieldStatus(
  field: any,
  side: 'A' | 'B'
): string {

  if (!this.comparisonResult || !field) {
    return 'unchanged';
  }

  const change = this.comparisonResult.fieldChanges.find(
    (item: any) => item.field?.id === field.id
  );

  if (!change) {
    return 'unchanged';
  }

  if (change.status === 'added') {
    return side === 'B' ? 'added' : 'unchanged';
  }

  if (change.status === 'removed') {
    return side === 'A' ? 'removed' : 'unchanged';
  }

  if (change.status === 'modified') {
    return 'modified';
  }

  return 'unchanged';
}

// CLOSE DELETED CAMPAIGN DETAILS
closeDeletedDetails(): void {
  this.selectedDeletedForm = null;
  this.deletedFormVersions = [];
}
  

loadForms(): void {
  this.busy = true;
  this.error = '';

  // If Deleted is selected, fetch only soft-deleted campaigns
  if (this.status === 'deleted') {
    this.forms = [];
    this.archivedForms = [];

    if (!this.isAdmin) {
      this.deletedForms = [];
      this.busy = false;
      return;
    }

    this.api.deletedForms(this.search).subscribe({
      next: response => {
        this.deletedForms = response.forms || [];
        this.busy = false;
      },
      error: err => {
        this.deletedForms = [];
        this.error = this.apiMessage(err);
        this.busy = false;
      }
    });

    return;
  }

  // Fetch active and archived campaigns
  this.api.forms(this.search, this.status).subscribe({
    next: response => {
      const allForms: FormSummary[] = (response.forms || []).map((item: any) => ({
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

      this.forms = allForms.filter(
        form => form.status !== 'archived'
      );

      this.archivedForms = allForms.filter(
        form => form.status === 'archived'
      );

      // Show deleted campaigns only when All status is selected
      if (this.status === '') {
        this.loadDeletedForms();
      } else {
        this.deletedForms = [];
      }

      this.busy = false;
    },
    error: err => {
      this.forms = [];
      this.archivedForms = [];
      this.deletedForms = [];
      this.error = this.apiMessage(err);
      this.busy = false;
    }
  });
}


// LOAD DELETED CAMPAIGNS
loadDeletedForms(): void {
  if (!this.isAdmin) {
    return;
  }

  this.api.deletedForms(this.search).subscribe({
    next: response => {
      this.deletedForms = response.forms || [];
    },
    error: err => {
      console.error('Unable to load deleted campaigns:', err);
      this.error = 'Unable to load deleted campaigns.';
    }
  });
}

loadSubmissions(): void {
  this.submissionsBusy = true;
  this.error = '';
  this.submissions = [];
  this.submissionCampaigns = [];

  this.api.allSubmissions().subscribe({
    next: (response: SubmissionsResponse) => {
      const allSubmissions = response.submissions || [];

      // Display submissions from active and deleted campaigns
      this.submissions = allSubmissions.map((submission: any) => ({
        ...submission,
        campaignName: submission.campaignName || 'Unknown campaign'
      }));

      // Load active campaigns for the campaign filter
      this.api.forms().subscribe({
        next: (formsResponse) => {
          const activeCampaigns = (formsResponse.forms || []).map(
            (campaign: any) => ({
              id: campaign.id,
              name: campaign.name
            })
          );

          // Include deleted campaigns that have retained submissions
          const campaignsFromSubmissions = allSubmissions.map(
            (submission: any) => ({
              id: submission.formId,
              name: submission.campaignName || 'Unknown campaign'
            })
          );

          // Combine campaigns and remove duplicate IDs
          const combinedCampaigns = [
            ...activeCampaigns,
            ...campaignsFromSubmissions
          ];

          this.submissionCampaigns = Array.from(
            new Map(
              combinedCampaigns.map(campaign => [
                campaign.id,
                campaign
              ])
            ).values()
          );

          this.submissionsBusy = false;
        },
        error: (err) => {
          console.error('Unable to load campaigns:', err);
          this.error = 'Unable to load campaign information.';
          this.submissionsBusy = false;
        }
      });
    },
    error: (err) => {
      console.error('Unable to load all submissions:', err);
      this.error = 'Unable to load submissions. Please try again.';
      this.submissionsBusy = false;
    }
  });
}


private formatAnalyticsDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

formatAnalyticsDateForInput(): string {
  return this.formatAnalyticsDate(new Date());
}


private getAnalyticsDateRange(): { startDate: string; endDate: string } {
  const today = new Date();
  const endDate = this.formatAnalyticsDate(today);

  if (this.analyticsDateRange === 'custom') {
    return {
      startDate: this.analyticsCustomStartDate,
      endDate: this.analyticsCustomEndDate
    };
  }

  const days = Number(this.analyticsDateRange);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  start.setDate(start.getDate() - (days - 1));

  return {
    startDate: this.formatAnalyticsDate(start),
    endDate
  };
}

onAnalyticsDateRangeChange(): void {
  this.analyticsDateError = '';

  if (this.analyticsDateRange !== 'custom') {
    this.loadAnalytics();
  }
}

applyCustomAnalyticsDateRange(): void {
  this.analyticsDateError = '';

  if (!this.analyticsCustomStartDate || !this.analyticsCustomEndDate) {
    this.analyticsDateError = 'Please select both start and end dates.';
    return;
  }

  if (this.analyticsCustomStartDate > this.analyticsCustomEndDate) {
    this.analyticsDateError = 'Start date cannot be after end date.';
    return;
  }

  this.loadAnalytics();
}


loadAnalytics(): void {
  const range = this.getAnalyticsDateRange();

  this.analyticsBusy = true;
  this.analyticsDateError = '';
  this.error = '';

  this.api.analyticsOverview().subscribe({
    next: (response) => {
      this.analyticsOverview = response.overview;

      this.api.analyticsSubmissionTrend(
        range.startDate,
        range.endDate
      ).subscribe({
        next: (trendResponse) => {
          this.analyticsTrend = trendResponse.trend || [];

          this.api.analyticsCampaignPerformance(
            range.startDate,
            range.endDate
          ).subscribe({
            next: (campaignResponse) => {
              this.analyticsCampaigns = campaignResponse.campaigns || [];

              this.api.analyticsUtmPerformance(
                range.startDate,
                range.endDate
              ).subscribe({
                next: (utmResponse) => {
                  this.analyticsUtmTotalSubmissions =
                    utmResponse.totalTrackedSubmissions || 0;

                  this.analyticsUtmUniqueSources =
                    utmResponse.uniqueSources || 0;

                  this.analyticsUtmSources = utmResponse.sources || [];
                  this.analyticsUtmMediums = utmResponse.mediums || [];
                  this.analyticsUtmCampaigns = utmResponse.campaigns || [];

                  this.analyticsBusy = false;
                },
                error: (err) => {
                  console.error('UTM performance error:', err);
                  this.error = 'Unable to load UTM performance.';
                  this.analyticsBusy = false;
                }
              });
            },
            error: (err) => {
              console.error('Campaign performance error:', err);
              this.error = 'Unable to load campaign performance.';
              this.analyticsBusy = false;
            }
          });
        },
        error: (err) => {
          console.error('Submission trend error:', err);
          this.error = 'Unable to load submission trends.';
          this.analyticsBusy = false;
        }
      });
    },
    error: (err) => {
      console.error('Analytics overview error:', err);
      this.error = this.apiMessage(err);
      this.analyticsBusy = false;
    }
  });
}


getTrendMax(): number {
  if (!this.analyticsTrend.length) return 1;

  return Math.max(
    1,
    ...this.analyticsTrend.map(item => item.count)
  );
}

getTrendBarHeight(count: number): number {
  return (count / this.getTrendMax()) * 100;
}

getCampaignBarWidth(count: number): number {
  const max = Math.max(
    1,
    ...this.analyticsCampaigns.map(item => item.submissionCount)
  );

  return (count / max) * 100;
}

getUtmBarWidth(
  count: number,
  type: 'source' | 'medium' | 'campaign'
): number {
  let values: number[] = [];

  if (type === 'source') {
    values = this.analyticsUtmSources.map(item => item.submissionCount);
  } else if (type === 'medium') {
    values = this.analyticsUtmMediums.map(item => item.submissionCount);
  } else {
    values = this.analyticsUtmCampaigns.map(item => item.submissionCount);
  }

  const max = Math.max(1, ...values);

  return (count / max) * 100;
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
      this.bannerImageUrl = item.definition?.bannerImageUrl || '';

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
      this.bannerImageUrl = form.definition?.bannerImageUrl || '';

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
      this.router.navigateByUrl('/admin/dashboard');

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

// SAVE FORM
  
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
      bannerImageUrl: this.bannerImageUrl,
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

// Upload campaign banner image
onBannerSelected(event: Event): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (!file) {
    return;
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    this.error = 'Please select a JPG, PNG, or WebP image.';
    input.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    this.error = 'Banner image must not exceed 5 MB.';
    input.value = '';
    return;
  }

  this.bannerUploading = true;
  this.error = '';
  this.message = '';

  this.api.uploadBanner(file).subscribe({
    next: response => {
      this.bannerImageUrl = response.bannerUrl;
      this.bannerUploading = false;
      this.message = 'Banner uploaded successfully.';
      input.value = '';
    },
    error: err => {
      this.error = this.apiMessage(err);
      this.bannerUploading = false;
      input.value = '';
    }
  });
}

// Remove selected campaign banner
removeBanner(): void {
  this.bannerImageUrl = '';
  this.message = 'Banner removed. Save the draft to apply this change.';
  this.error = '';
}

// PUBLISH FORM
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
      'utm_campaign',
      'utm_term',
    'utm_content'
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