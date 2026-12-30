import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CLAIM_STATUSES,
  DashboardSummary,
  POLICY_STATUSES,
  VERIFICATION_STATUSES,
} from '../../models/insurance.models';
import { extractApiError } from '../../services/api-error.util';
import { DashboardService } from '../../services/dashboard.service';
import { AlertBannerComponent } from '../../shared/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

interface StatusBarItem {
  status: string;
  label: string;
  count: number;
  percentage: number;
  barClass: string;
}

interface DocumentStatusItem {
  status: string;
  label: string;
  count: number;
  percentage: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="dashboard-stack">
      <!-- Row 1: Editorial Hero + Portfolio Pulse -->
      <div class="bento-grid">
        <section
          class="bento-card bento-cream hero-card"
          [ngClass]="!loading && summary ? 'bento-span-8' : 'bento-span-12'"
        >
          <div class="hero-top">
            <div class="hero-logo-wrap">
              <img
                src="/assets/ipacas-logo.png"
                alt="IPACAS"
                class="hero-logo"
              />
            </div>
            <div class="hero-copy">
              <div class="bento-pill-tag mb-2">
                <span class="live-dot" aria-hidden="true"></span>
                Operations Hub
              </div>
              <h1 class="hero-title">Insurance Operations Workspace</h1>
              <p class="hero-subtitle mb-0" *ngIf="!loading && summary; else defaultSubtitle">
                Tracking
                <strong class="tabular-nums">{{ summary.activePolicies }}</strong>
                active policies,
                <strong class="tabular-nums">{{ summary.openClaims }}</strong>
                open claims, and
                <strong class="tabular-nums">{{ summary.pendingDocumentsCount }}</strong>
                documents awaiting verification right now.
              </p>
              <ng-template #defaultSubtitle>
                <p class="hero-subtitle mb-0">
                  Live overview of policies, claims, pending document verifications, and portfolio metrics.
                </p>
              </ng-template>
            </div>
          </div>

          <div class="hero-actions">
            <a routerLink="/policies/new" class="hero-pill-btn hero-pill-primary">
              <i class="bi bi-plus-lg"></i> Issue Policy
            </a>
            <a routerLink="/claims/new" class="hero-pill-btn hero-pill-soft">
              <i class="bi bi-plus-lg"></i> Register Claim
            </a>
            <a routerLink="/customers/new" class="hero-pill-btn hero-pill-soft">
              <i class="bi bi-plus-lg"></i> Add Customer
            </a>
            <button
              type="button"
              class="hero-pill-btn hero-pill-ghost ms-md-auto"
              [disabled]="loading"
              (click)="loadSummary()"
            >
              <i class="bi bi-arrow-clockwise" [class.spin]="loading"></i>
              Refresh
            </button>
          </div>
        </section>

        <section
          *ngIf="!loading && summary"
          class="bento-card bento-mint bento-span-4 pulse-card"
        >
          <div class="d-flex justify-content-between align-items-start gap-2">
            <div>
              <div class="bento-kpi-label">Claims Approval Pulse</div>
              <div class="pulse-ratio-row">
                <span class="bento-kpi-value tabular-nums">
                  {{ summary.totalApprovedAmount | currency: 'USD' : 'symbol' : '1.0-0' }}
                </span>
                <span class="bento-pill-tag tabular-nums">
                  {{ approvalRatio | number: '1.0-0' }}%
                </span>
              </div>
            </div>
            <span class="bento-icon-chip chip-mint" aria-hidden="true">
              <i class="bi bi-graph-up-arrow"></i>
            </span>
          </div>

          <div class="pulse-meta tabular-nums">
            Approved of
            <strong>{{ summary.totalClaimedAmount | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
            total claimed across {{ summary.totalClaims }} claims
          </div>

          <div class="mt-auto pt-3">
            <div class="bento-progress mb-3">
              <div
                class="bento-progress-bar bar-mint"
                role="progressbar"
                [style.width.%]="approvalRatio"
                [attr.aria-valuenow]="approvalRatio | number: '1.0-0'"
                aria-valuemin="0"
                aria-valuemax="100"
              ></div>
            </div>
            <a routerLink="/claims" class="pulse-link">
              Inspect claims ledger <i class="bi bi-arrow-right"></i>
            </a>
          </div>
        </section>
      </div>

      <!-- Error & Loading States -->
      <div *ngIf="errorMessage" class="d-flex flex-column gap-2 align-items-start">
        <div class="w-100">
          <app-alert-banner
            type="danger"
            [message]="errorMessage"
            (dismissed)="errorMessage = ''"
          ></app-alert-banner>
        </div>
        <button type="button" class="hero-pill-btn hero-pill-soft" (click)="loadSummary()">
          <i class="bi bi-arrow-clockwise"></i> Retry
        </button>
      </div>

      <app-loading-spinner
        *ngIf="loading"
        message="Loading operations dashboard..."
      ></app-loading-spinner>

      <ng-container *ngIf="!loading && summary">
        <!-- Row 2: 4 Pastel KPI Bento Tiles -->
        <div class="bento-grid">
          <div class="bento-card bento-card-hover bento-coral bento-span-3 bento-kpi kpi-tile">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <span class="bento-kpi-label">Active Policies</span>
              <span class="bento-icon-chip chip-coral" aria-hidden="true">
                <i class="bi bi-shield-check"></i>
              </span>
            </div>
            <div class="bento-kpi-value tabular-nums">{{ summary.activePolicies }}</div>
            <div class="bento-kpi-meta d-flex flex-wrap align-items-center gap-2">
              <span class="tabular-nums">of {{ summary.totalPolicies }} total</span>
              <span *ngIf="summary.expiringSoonPolicies > 0" class="bento-pill-tag tabular-nums">
                {{ summary.expiringSoonPolicies }} expiring soon
              </span>
            </div>
            <a routerLink="/policies" class="stretched-link" aria-label="View policies"></a>
          </div>

          <div class="bento-card bento-card-hover bento-lavender bento-span-3 bento-kpi kpi-tile">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <span class="bento-kpi-label">Open Claims</span>
              <span class="bento-icon-chip chip-lavender" aria-hidden="true">
                <i class="bi bi-clipboard2-pulse"></i>
              </span>
            </div>
            <div class="bento-kpi-value tabular-nums">{{ summary.openClaims }}</div>
            <div class="bento-kpi-meta tabular-nums">
              <span>of {{ summary.totalClaims }} total</span>
              <span class="kpi-dot">·</span>
              <span>
                {{ summary.totalClaimedAmount | currency: 'USD' : 'symbol' : '1.0-0' }} claimed
              </span>
            </div>
            <a routerLink="/claims" class="stretched-link" aria-label="View claims"></a>
          </div>

          <div class="bento-card bento-card-hover bento-butter bento-span-3 bento-kpi kpi-tile">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <span class="bento-kpi-label">Pending Documents</span>
              <span class="bento-icon-chip chip-butter" aria-hidden="true">
                <i class="bi bi-file-earmark-medical"></i>
              </span>
            </div>
            <div class="bento-kpi-value tabular-nums">{{ summary.pendingDocumentsCount }}</div>
            <div class="bento-kpi-meta">
              Awaiting verification
              <span class="kpi-cta">Review queue <i class="bi bi-arrow-right"></i></span>
            </div>
            <a
              routerLink="/documents"
              [queryParams]="{ verificationStatus: 'PENDING' }"
              class="stretched-link"
              aria-label="Open pending documents queue"
            ></a>
          </div>

          <div class="bento-card bento-card-hover bento-mint bento-span-3 bento-kpi kpi-tile">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <span class="bento-kpi-label">Customers &amp; Products</span>
              <span class="bento-icon-chip chip-mint" aria-hidden="true">
                <i class="bi bi-people"></i>
              </span>
            </div>
            <div class="bento-kpi-value tabular-nums">{{ summary.totalCustomers }}</div>
            <div class="bento-kpi-meta d-flex flex-wrap align-items-center gap-2 tabular-nums">
              <span>customers</span>
              <span class="kpi-dot">·</span>
              <a routerLink="/products" class="kpi-sublink">
                {{ summary.activeProducts }}/{{ summary.totalProducts }} active products
              </a>
            </div>
            <a routerLink="/customers" class="stretched-link" aria-label="View customers"></a>
          </div>
        </div>

        <!-- Row 3: 3 Glass Breakdown Bento Tiles -->
        <div class="bento-grid">
          <section class="bento-card bento-span-4 breakdown-card">
            <div class="card-top-row">
              <h2 class="bento-section-title mb-0">
                <span class="bento-icon-chip chip-coral chip-sm" aria-hidden="true">
                  <i class="bi bi-pie-chart"></i>
                </span>
                Policy Status
              </h2>
              <span class="bento-pill-tag tabular-nums">{{ summary.totalPolicies }} total</span>
            </div>
            <div class="status-list">
              <a
                *ngFor="let item of policyStatusBars"
                [routerLink]="['/policies']"
                [queryParams]="{ status: item.status }"
                class="status-row"
              >
                <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <app-status-badge [status]="item.status"></app-status-badge>
                  <span class="status-count tabular-nums">
                    <strong>{{ item.count }}</strong>
                    <span class="text-muted">({{ item.percentage | number: '1.0-0' }}%)</span>
                  </span>
                </div>
                <div class="bento-progress">
                  <div
                    class="bento-progress-bar"
                    [ngClass]="item.barClass"
                    role="progressbar"
                    [style.width.%]="item.percentage"
                    [attr.aria-valuenow]="item.count"
                    aria-valuemin="0"
                    [attr.aria-valuemax]="summary.totalPolicies || 1"
                  ></div>
                </div>
              </a>
            </div>
          </section>

          <section class="bento-card bento-span-4 breakdown-card">
            <div class="card-top-row">
              <h2 class="bento-section-title mb-0">
                <span class="bento-icon-chip chip-indigo chip-sm" aria-hidden="true">
                  <i class="bi bi-bar-chart-line"></i>
                </span>
                Claim Lifecycle
              </h2>
              <span class="bento-pill-tag tabular-nums">{{ summary.totalClaims }} total</span>
            </div>
            <div class="status-list">
              <a
                *ngFor="let item of claimStatusBars"
                [routerLink]="['/claims']"
                [queryParams]="{ status: item.status }"
                class="status-row"
              >
                <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <app-status-badge [status]="item.status"></app-status-badge>
                  <span class="status-count tabular-nums">
                    <strong>{{ item.count }}</strong>
                    <span class="text-muted">({{ item.percentage | number: '1.0-0' }}%)</span>
                  </span>
                </div>
                <div class="bento-progress">
                  <div
                    class="bento-progress-bar"
                    [ngClass]="item.barClass"
                    role="progressbar"
                    [style.width.%]="item.percentage"
                    [attr.aria-valuenow]="item.count"
                    aria-valuemin="0"
                    [attr.aria-valuemax]="summary.totalClaims || 1"
                  ></div>
                </div>
              </a>
            </div>
          </section>

          <section class="bento-card bento-lavender bento-span-4 breakdown-card">
            <div class="card-top-row">
              <h2 class="bento-section-title mb-0">
                <span class="bento-icon-chip chip-lavender chip-sm" aria-hidden="true">
                  <i class="bi bi-folder-check"></i>
                </span>
                Document Verification
              </h2>
              <span class="bento-pill-tag tabular-nums">{{ totalDocuments }} total</span>
            </div>

            <div class="doc-pill-grid">
              <a
                *ngFor="let docStat of documentStatusPills"
                routerLink="/documents"
                [queryParams]="{ verificationStatus: docStat.status }"
                class="doc-pill-item"
              >
                <app-status-badge [status]="docStat.status"></app-status-badge>
                <span class="doc-pill-count tabular-nums">{{ docStat.count }}</span>
                <span class="doc-pill-pct tabular-nums">{{ docStat.percentage | number: '1.0-0' }}%</span>
              </a>
            </div>

            <div class="mt-auto pt-3">
              <div class="d-flex justify-content-between align-items-center small mb-1">
                <span class="fw-medium">Verification completion</span>
                <span class="fw-semibold tabular-nums">{{ verifiedDocRatio | number: '1.0-0' }}%</span>
              </div>
              <div class="bento-progress mb-3">
                <div
                  class="bento-progress-bar bar-lavender"
                  role="progressbar"
                  [style.width.%]="verifiedDocRatio"
                  [attr.aria-valuenow]="verifiedDocRatio | number: '1.0-0'"
                  aria-valuemin="0"
                  aria-valuemax="100"
                ></div>
              </div>
              <a routerLink="/documents" class="pulse-link">
                Open verification queue <i class="bi bi-arrow-right"></i>
              </a>
            </div>
          </section>
        </div>

        <!-- Row 4: Asymmetric Operational Tables -->
        <div class="bento-grid">
          <section class="bento-card bento-table-card bento-span-7">
            <div class="card-top-row px-4 pt-4 pb-3 mb-0">
              <h2 class="bento-section-title mb-0">
                <span class="bento-icon-chip chip-indigo chip-sm" aria-hidden="true">
                  <i class="bi bi-clock-history"></i>
                </span>
                Recent Claims
              </h2>
              <a routerLink="/claims" class="hero-pill-btn hero-pill-soft btn-pill-sm">
                View All
              </a>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Claim #</th>
                    <th>Customer</th>
                    <th>Policy #</th>
                    <th>Incident Date</th>
                    <th class="text-end">Claimed</th>
                    <th class="text-center">Status</th>
                    <th class="text-end"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let claim of summary.recentClaims">
                    <td>
                      <a
                        [routerLink]="['/claims', claim.claimId]"
                        class="code-identifier fw-semibold text-decoration-none"
                      >
                        {{ claim.claimNumber }}
                      </a>
                    </td>
                    <td>{{ claim.customerName || '—' }}</td>
                    <td>
                      <a
                        [routerLink]="['/policies', claim.policyId]"
                        class="code-identifier text-decoration-none text-secondary"
                      >
                        {{ claim.policyNumber || ('Policy #' + claim.policyId) }}
                      </a>
                    </td>
                    <td class="text-nowrap tabular-nums">
                      {{ claim.incidentDate | date: 'mediumDate' }}
                    </td>
                    <td class="text-end tabular-nums">
                      <div class="fw-semibold">
                        {{ claim.claimedAmount | currency: 'USD' : 'symbol' : '1.2-2' }}
                      </div>
                      <div *ngIf="claim.approvedAmount != null" class="small text-success">
                        Appr. {{ claim.approvedAmount | currency: 'USD' : 'symbol' : '1.2-2' }}
                      </div>
                    </td>
                    <td class="text-center">
                      <app-status-badge [status]="claim.claimStatus"></app-status-badge>
                    </td>
                    <td class="text-end">
                      <a
                        [routerLink]="['/claims', claim.claimId]"
                        class="hero-pill-btn hero-pill-soft btn-pill-sm"
                        aria-label="View claim"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                  <tr *ngIf="summary.recentClaims.length === 0">
                    <td colspan="7" class="text-center py-5 text-muted">
                      No recent claims recorded.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <div class="bento-span-5 queue-stack">
            <!-- Pending / Rejected Documents Queue -->
            <section class="bento-card bento-butter queue-card">
              <div class="card-top-row">
                <h2 class="bento-section-title mb-0">
                  <span class="bento-icon-chip chip-butter chip-sm" aria-hidden="true">
                    <i class="bi bi-exclamation-circle"></i>
                  </span>
                  Pending / Rejected Docs
                </h2>
                <a
                  routerLink="/documents"
                  [queryParams]="{ verificationStatus: 'PENDING' }"
                  class="hero-pill-btn hero-pill-soft btn-pill-sm"
                >
                  View All
                </a>
              </div>

              <div class="queue-list" *ngIf="summary.pendingDocuments.length > 0; else noDocs">
                <div class="queue-item" *ngFor="let doc of summary.pendingDocuments">
                  <div class="min-w-0">
                    <div class="fw-semibold text-truncate">{{ formatLabel(doc.documentType) }}</div>
                    <div class="small text-muted d-flex flex-wrap align-items-center gap-1 mt-1">
                      <span class="code-identifier">{{ doc.documentReference }}</span>
                      <span>·</span>
                      <a
                        [routerLink]="['/claims', doc.claimId]"
                        class="code-identifier text-decoration-none fw-semibold"
                      >
                        {{ doc.claimNumber || ('Claim #' + doc.claimId) }}
                      </a>
                    </div>
                  </div>
                  <div class="queue-item-right">
                    <app-status-badge [status]="doc.verificationStatus"></app-status-badge>
                    <div class="d-flex gap-1 mt-2 justify-content-end">
                      <a
                        [routerLink]="['/claims', doc.claimId]"
                        class="hero-pill-btn hero-pill-soft btn-pill-xs"
                      >
                        Claim
                      </a>
                      <a
                        [routerLink]="['/documents', doc.documentId, 'edit']"
                        class="hero-pill-btn hero-pill-primary btn-pill-xs"
                      >
                        Review
                      </a>
                    </div>
                  </div>
                </div>
              </div>
              <ng-template #noDocs>
                <div class="empty-inline">
                  <i class="bi bi-check-circle text-success"></i>
                  No pending or rejected documents in the queue.
                </div>
              </ng-template>
            </section>

            <!-- Policies Expiring Soon -->
            <section class="bento-card bento-coral queue-card">
              <div class="card-top-row">
                <h2 class="bento-section-title mb-0">
                  <span class="bento-icon-chip chip-coral chip-sm" aria-hidden="true">
                    <i class="bi bi-calendar-event"></i>
                  </span>
                  Policies Expiring Soon
                </h2>
                <a
                  routerLink="/policies"
                  [queryParams]="{ status: 'ACTIVE' }"
                  class="hero-pill-btn hero-pill-soft btn-pill-sm"
                >
                  View All
                </a>
              </div>

              <div class="queue-list" *ngIf="summary.expiringPolicies.length > 0; else noExpiring">
                <div class="queue-item" *ngFor="let policy of summary.expiringPolicies">
                  <div class="min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                      <a
                        [routerLink]="['/policies', policy.policyId]"
                        class="code-identifier fw-semibold text-decoration-none"
                      >
                        {{ policy.policyNumber }}
                      </a>
                      <app-status-badge [status]="policy.policyStatus"></app-status-badge>
                    </div>
                    <div class="small text-muted text-truncate mt-1">
                      {{ policy.customerName || ('Customer #' + policy.customerId) }}
                      <ng-container *ngIf="policy.productName">
                        · {{ policy.productName }}
                      </ng-container>
                    </div>
                  </div>
                  <div class="queue-item-right">
                    <span class="small fw-semibold tabular-nums text-nowrap">
                      {{ policy.endDate | date: 'mediumDate' }}
                    </span>
                    <div class="mt-2">
                      <a
                        [routerLink]="['/policies', policy.policyId]"
                        class="hero-pill-btn hero-pill-soft btn-pill-xs"
                      >
                        View Policy
                      </a>
                    </div>
                  </div>
                </div>
              </div>
              <ng-template #noExpiring>
                <div class="empty-inline">
                  <i class="bi bi-check-circle text-success"></i>
                  No policies expiring in the next 30 days.
                </div>
              </ng-template>
            </section>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [
    `:host{display:block}.dashboard-stack,.queue-stack{display:flex;flex-direction:column;gap:1.125rem}
.hero-card{display:flex;flex-direction:column;justify-content:space-between;gap:1.25rem;padding:1.625rem}
.hero-top{display:flex;align-items:center;gap:1.25rem}
.hero-logo-wrap{flex-shrink:0;width:78px;height:78px;padding:.45rem;border-radius:1.25rem;background:rgba(255,255,255,.85);border:1px solid rgba(255,255,255,.9);box-shadow:0 8px 24px rgba(15,23,42,.06);display:grid;place-items:center}
.hero-logo{width:100%;height:100%;object-fit:contain;display:block}
.hero-copy{min-width:0}
.hero-title{font-size:clamp(1.375rem,2.2vw,1.85rem);font-weight:800;letter-spacing:-.03em;line-height:1.15;margin:0 0 .4rem}
.hero-subtitle{font-size:.9375rem;color:#475569;max-width:44rem}
.live-dot{width:7px;height:7px;border-radius:999px;background:#10b981;display:inline-block;box-shadow:0 0 0 3px rgba(16,185,129,.22)}
.hero-actions{display:flex;flex-wrap:wrap;align-items:center;gap:.625rem}
.hero-pill-btn{border-radius:999px;padding:.475rem .95rem;font-size:.8125rem;font-weight:600;display:inline-flex;align-items:center;gap:.375rem;text-decoration:none;border:1px solid transparent;cursor:pointer;transition:transform .16s ease,background-color .16s ease}
.hero-pill-btn:hover:not(:disabled){transform:translateY(-1px)}
.hero-pill-btn:disabled{opacity:.6;cursor:not-allowed}
.hero-pill-primary{background:#1e293b;color:#fff;box-shadow:0 4px 12px rgba(15,23,42,.14)}
.hero-pill-primary:hover:not(:disabled){background:#0f172a;color:#fff}
.hero-pill-soft{background:rgba(255,255,255,.78);border-color:rgba(15,23,42,.1);color:#1e293b}
.hero-pill-soft:hover:not(:disabled){background:#fff;color:#0f172a}
.hero-pill-ghost{background:transparent;border-color:rgba(15,23,42,.12);color:#475569}
.hero-pill-ghost:hover:not(:disabled){background:rgba(255,255,255,.6);color:#0f172a}
.btn-pill-sm{padding:.32rem .75rem;font-size:.775rem}
.btn-pill-xs{padding:.22rem .58rem;font-size:.72rem}
.pulse-card{display:flex;flex-direction:column;padding:1.5rem}
.pulse-ratio-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:.5rem;margin-top:.3rem}
.pulse-meta{font-size:.84rem;color:#334155;margin-top:.5rem}
.pulse-link{display:inline-flex;align-items:center;gap:.35rem;font-size:.82rem;font-weight:600;color:#1e293b;text-decoration:none}
.pulse-link:hover,.kpi-sublink:hover{color:#0f172a;text-decoration:underline}
.kpi-tile{position:relative;min-height:148px;justify-content:space-between}
.kpi-dot{margin:0 .25rem;opacity:.55}
.kpi-cta{display:inline-flex;align-items:center;gap:.25rem;margin-left:.35rem;font-weight:600;color:#1e293b}
.kpi-sublink{position:relative;z-index:2;color:#1e293b;font-weight:600;text-decoration:none}
.breakdown-card,.queue-card{display:flex;flex-direction:column;padding:1.375rem}
.card-top-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;margin-bottom:1rem}
.chip-sm{width:34px;height:34px;font-size:.95rem;border-radius:.7rem}
.status-list{display:flex;flex-direction:column;gap:.75rem}
.status-row{display:block;text-decoration:none;color:inherit;padding:.25rem .35rem;margin:0 -.35rem;border-radius:.6rem;transition:background-color .14s ease}
.status-row:hover{background:rgba(15,23,42,.04)}
.status-count{display:inline-flex;align-items:center;gap:.3rem;font-size:.8rem}
.doc-pill-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}
.doc-pill-item,.queue-item{background:rgba(255,255,255,.66);border:1px solid rgba(255,255,255,.85);border-radius:.9rem;transition:transform .15s ease,background-color .15s ease}
.doc-pill-item{display:flex;flex-direction:column;align-items:flex-start;gap:.35rem;padding:.8rem;text-decoration:none;color:inherit}
.doc-pill-item:hover{transform:translateY(-2px);background:rgba(255,255,255,.92)}
.doc-pill-count{font-size:1.35rem;font-weight:800;line-height:1;letter-spacing:-.02em}
.doc-pill-pct{font-size:.75rem;color:#64748b}
.queue-list{display:flex;flex-direction:column;gap:.625rem}
.queue-item{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.75rem .875rem}
.queue-item:hover{background:rgba(255,255,255,.9)}
.queue-item-right{flex-shrink:0;text-align:right}
.empty-inline{display:flex;align-items:center;gap:.5rem;padding:1.15rem .9rem;border-radius:.9rem;background:rgba(255,255,255,.55);font-size:.86rem;color:#475569}
.spin{animation:dash-spin .8s linear infinite}
@keyframes dash-spin{to{transform:rotate(360deg)}}
@media(max-width:767.98px){.hero-top,.queue-item{flex-direction:column;align-items:flex-start}.doc-pill-grid{grid-template-columns:1fr}.queue-item-right{text-align:left}}`,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  summary: DashboardSummary | null = null;
  claimStatusBars: StatusBarItem[] = [];
  policyStatusBars: StatusBarItem[] = [];
  documentStatusPills: DocumentStatusItem[] = [];

  approvalRatio = 0;
  totalDocuments = 0;
  verifiedDocRatio = 0;

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading = true;
    this.errorMessage = '';
    this.dashboardService.getSummary().subscribe({
      next: (data: DashboardSummary) => {
        this.summary = data;
        this.buildMetrics(data);
        this.loading = false;
      },
      error: (err: unknown) => {
        this.errorMessage = extractApiError(err).message;
        this.loading = false;
      },
    });
  }

  private buildMetrics(data: DashboardSummary): void {
    this.approvalRatio =
      data.totalClaimedAmount > 0
        ? Math.min(100, (data.totalApprovedAmount / data.totalClaimedAmount) * 100)
        : 0;

    const claimsMap = data.claimsByStatus ?? {};
    const totalClaims =
      data.totalClaims || Object.values(claimsMap).reduce((sum, n) => sum + n, 0);

    this.claimStatusBars = CLAIM_STATUSES.map((status) => {
      const count = claimsMap[status] ?? 0;
      return {
        status,
        label: this.formatLabel(status),
        count,
        percentage: totalClaims > 0 ? (count / totalClaims) * 100 : 0,
        barClass: this.getClaimBarClass(status),
      };
    });

    const policiesMap = data.policiesByStatus ?? {};
    const totalPolicies =
      data.totalPolicies || Object.values(policiesMap).reduce((sum, n) => sum + n, 0);

    this.policyStatusBars = POLICY_STATUSES.map((status) => {
      const count = policiesMap[status] ?? 0;
      return {
        status,
        label: this.formatLabel(status),
        count,
        percentage: totalPolicies > 0 ? (count / totalPolicies) * 100 : 0,
        barClass: this.getPolicyBarClass(status),
      };
    });

    const docsMap = data.documentsByStatus ?? {};
    const totalDocs = Object.values(docsMap).reduce((sum, n) => sum + n, 0);
    this.totalDocuments = totalDocs;
    this.verifiedDocRatio =
      totalDocs > 0 ? Math.min(100, ((docsMap['VERIFIED'] ?? 0) / totalDocs) * 100) : 0;

    this.documentStatusPills = VERIFICATION_STATUSES.map((status) => {
      const count = docsMap[status] ?? 0;
      return {
        status,
        label: this.formatLabel(status),
        count,
        percentage: totalDocs > 0 ? (count / totalDocs) * 100 : 0,
      };
    });
  }

  private getClaimBarClass(status: string): string {
    switch (status) {
      case 'APPROVED':
        return 'bar-mint';
      case 'REJECTED':
        return 'bar-coral';
      case 'PENDING_DOCUMENTS':
        return 'bar-butter';
      case 'UNDER_REVIEW':
        return 'bar-lavender';
      case 'CLOSED':
        return 'bar-indigo';
      default:
        return 'bar-indigo';
    }
  }

  private getPolicyBarClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'bar-mint';
      case 'RENEWED':
        return 'bar-indigo';
      case 'EXPIRED':
        return 'bar-butter';
      case 'CANCELLED':
        return 'bar-coral';
      default:
        return 'bar-lavender';
    }
  }

  formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
