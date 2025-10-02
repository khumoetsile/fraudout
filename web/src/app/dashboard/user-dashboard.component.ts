import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AppConfigService } from '../core/services/app-config.service';
import { FormControl } from '@angular/forms';

@Component({
  template: `
  <div class="pro-dashboard">
    <div class="header">
      <div class="title">
        <h1>Dashboard</h1>
        <p>Quick overview of your fraud reporting activity</p>
          </div>
      <div class="header-actions">
        <button mat-stroked-button routerLink="/fraud/myflags">
          <mat-icon>list</mat-icon>
          My Flags
        </button>
        <button mat-raised-button color="primary" routerLink="/fraud/flag">
          <mat-icon>flag</mat-icon>
          Report Fraudster
        </button>
          </div>
          </div>

    <mat-progress-bar *ngIf="loading" mode="indeterminate"></mat-progress-bar>

    <div class="kpi-row" [class.dimmed]="loading">
      <div class="kpi" (click)="navigateToMyFlags()">
        <div class="kpi-icon kpi-primary"><mat-icon>flag</mat-icon></div>
        <div class="kpi-info">
          <div class="kpi-label">Total Flags</div>
          <div class="kpi-value">{{myFlagsCount}}</div>
          </div>
        </div>
      <div class="kpi" (click)="navigateToMyFlags('approved')">
        <div class="kpi-icon kpi-success"><mat-icon>verified</mat-icon></div>
        <div class="kpi-info">
          <div class="kpi-label">Approved</div>
          <div class="kpi-value">{{approvedFlagsCount}}</div>
      </div>
        </div>
      <div class="kpi" (click)="navigateToMyFlags('pending')">
        <div class="kpi-icon kpi-warning"><mat-icon>schedule</mat-icon></div>
        <div class="kpi-info">
          <div class="kpi-label">Pending</div>
          <div class="kpi-value">{{pendingFlagsCount}}</div>
            </div>
          </div>
      <div class="kpi" (click)="navigateToMyFlags('rejected')">
        <div class="kpi-icon kpi-danger"><mat-icon>cancel</mat-icon></div>
        <div class="kpi-info">
          <div class="kpi-label">Rejected</div>
          <div class="kpi-value">{{rejectedFlagsCount}}</div>
            </div>
          </div>
        </div>

    <mat-card class="combo-card" [class.dimmed]="loading">
      <div class="three-column-grid">
        <div class="left">
          <div class="section-title"><mat-icon>timeline</mat-icon><span>Recent Activity</span></div>
          <div class="activity-list" *ngIf="recentActivity.length > 0; else noActivity">
            <div class="activity" *ngFor="let activity of recentActivity">
              <div class="activity-badge"><mat-icon>{{activity.icon}}</mat-icon></div>
              <div class="info">
                <div class="title">{{activity.title}}</div>
                <div class="meta">{{activity.time}}</div>
            </div>
            </div>
          </div>
          <ng-template #noActivity>
            <div class="no-activity">
              <mat-icon>timeline</mat-icon>
              <p>No recent activity</p>
              <small>Your flag submissions and approvals will appear here</small>
            </div>
          </ng-template>
        </div>
        
        <div class="center">
          <div class="section-title"><mat-icon>bolt</mat-icon><span>Quick Actions</span></div>
          
          <!-- Primary Actions -->
          <div class="quick-grid">
            <a class="quick primary" routerLink="/fraud/search">
              <div class="quick-icon"><mat-icon>search</mat-icon></div>
              <div class="quick-content">
                <span class="quick-title">Search Fraudsters</span>
                <span class="quick-subtitle">Find existing reports</span>
            </div>
            </a>
            <a class="quick primary" routerLink="/fraud/flag">
              <div class="quick-icon"><mat-icon>add</mat-icon></div>
              <div class="quick-content">
                <span class="quick-title">Report Fraudster</span>
                <span class="quick-subtitle">Submit new flag</span>
          </div>
            </a>
            <a class="quick primary" routerLink="/fraud/myflags">
              <div class="quick-icon"><mat-icon>visibility</mat-icon></div>
              <div class="quick-content">
                <span class="quick-title">My Reports</span>
                <span class="quick-subtitle">{{myFlagsCount}} total</span>
            </div>
            </a>
          </div>

          <!-- Quick Stats -->
          <div class="quick-stats">
            <div class="stat-item">
              <div class="stat-icon pending"><mat-icon>schedule</mat-icon></div>
              <div class="stat-info">
                <span class="stat-value">{{pendingFlagsCount}}</span>
                <span class="stat-label">Pending</span>
            </div>
          </div>
            <div class="stat-item">
              <div class="stat-icon approved"><mat-icon>check_circle</mat-icon></div>
              <div class="stat-info">
                <span class="stat-value">{{approvedFlagsCount}}</span>
                <span class="stat-label">Approved</span>
            </div>
          </div>
            <div class="stat-item">
              <div class="stat-icon rejected"><mat-icon>cancel</mat-icon></div>
              <div class="stat-info">
                <span class="stat-value">{{rejectedFlagsCount}}</span>
                <span class="stat-label">Rejected</span>
              </div>
            </div>
          </div>

          <!-- Quick Tips -->
          <div class="quick-tips">
            <div class="tip-header">
              <mat-icon>lightbulb</mat-icon>
              <span>Quick Tips</span>
            </div>
            <div class="tip-content">
              <div class="tip-item">
                <mat-icon>info</mat-icon>
                <span>Always verify ID numbers before reporting</span>
            </div>
              <div class="tip-item">
                <mat-icon>security</mat-icon>
                <span>Include supporting documents when possible</span>
            </div>
          </div>
            </div>
          </div>
        
        <div class="right">
          <div class="section-title">
            <mat-icon>compare</mat-icon>
            <span>Fake vs Real</span>
            <span class="comparison-count" *ngIf="comparisonsTotal > 0">({{ comparisonsTotal }})</span>
            </div>
          
          <div class="filter-row">
            <mat-form-field appearance="outline" class="category-field">
              <mat-label>Filter by category</mat-label>
              <input
                type="text"
                matInput
                [matAutocomplete]="auto"
                [value]="selectedCategory"
                (input)="onFilterInput($event)"
                placeholder="e.g. Payslip, Bank Document...">
              <mat-icon matSuffix>search</mat-icon>
            </mat-form-field>
            <button 
              mat-icon-button 
              class="clear-filter-btn" 
              (click)="clearFilter()"
              [disabled]="!selectedCategory"
              matTooltip="Clear filter">
              <mat-icon>clear</mat-icon>
            </button>
            <mat-autocomplete #auto="matAutocomplete" (optionSelected)="onCategorySelected($event.option.value)">
              <mat-option *ngFor="let c of filteredCategories" [value]="c">{{ c }}</mat-option>
            </mat-autocomplete>
          </div>

          <!-- Compact Comparisons List -->
          <div class="compact-comparisons" *ngIf="comparisons.length > 0; else noComparisons">
            <div class="comparison-item" *ngFor="let c of paginatedComparisons">
              <div class="comparison-header">
                <div class="comparison-title">{{ c.title }}</div>
                <div class="comparison-category">{{ c.category }}</div>
            </div>
              <div class="comparison-images">
                <div class="image-container fake" (click)="openImageModal(c.fakeImagePath, c.title + ' - Fake')">
                  <div class="image-badge fake-badge">Fake</div>
                  <img [src]="resolveImage(c.fakeImagePath)" [alt]="c.title + ' fake'" loading="lazy">
                  <div class="image-overlay">
                    <mat-icon>zoom_in</mat-icon>
            </div>
          </div>
                <div class="vs-divider">
                  <mat-icon>compare_arrows</mat-icon>
            </div>
                <div class="image-container real" (click)="openImageModal(c.realImagePath, c.title + ' - Original')">
                  <div class="image-badge real-badge">Original</div>
                  <img [src]="resolveImage(c.realImagePath)" [alt]="c.title + ' original'" loading="lazy">
                  <div class="image-overlay">
                    <mat-icon>zoom_in</mat-icon>
              </div>
            </div>
          </div>
              <div class="comparison-notes" *ngIf="c.notes">
                <mat-icon>info</mat-icon>
                <span>{{ c.notes }}</span>
              </div>
            </div>
            
            <!-- Compact Pagination -->
            <div class="compact-pagination" *ngIf="comparisonsTotal > comparisonsPageSize">
              <mat-paginator
                [length]="comparisonsTotal"
                [pageSize]="comparisonsPageSize"
                [pageSizeOptions]="[4, 6, 8]"
                [pageIndex]="comparisonsPageIndex"
                (page)="onComparisonsPageChange($event)"
                [hidePageSize]="false"
                [showFirstLastButtons]="false">
              </mat-paginator>
                  </div>
                </div>
          
          <ng-template #noComparisons>
            <div class="no-comparisons">
              <mat-icon>compare_arrows</mat-icon>
              <p>No comparisons available</p>
                </div>
          </ng-template>
              </div>
            </div>
        </mat-card>

    <!-- Image Modal -->
    <div class="image-modal" *ngIf="showImageModal" (click)="closeImageModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ modalTitle }}</h3>
          <button mat-icon-button (click)="closeImageModal()" class="close-btn">
            <mat-icon>close</mat-icon>
                  </button>
              </div>
        <div class="modal-body">
          <img [src]="modalImageUrl" [alt]="modalTitle" class="modal-image">
                </div>
              </div>
            </div>
  </div>
  `,
  styles: [
    `.pro-dashboard{display:flex;flex-direction:column;gap:24px;max-width:1200px;margin:0 auto;padding:8px 0;background:linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%);min-height:100vh}`,
    `.header{display:flex;align-items:center;justify-content:space-between;gap:12px}`,
    `.header .title h1{margin:0;font-size:26px;font-weight:700;color:#111827}`,
    `.header .title p{margin:4px 0 0;color:#6b7280}`,
    `.header-actions{display:flex;gap:8px}`,
    `.header-actions button mat-icon{margin-right:6px}`,
    `.kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}`,
    `.kpi-row.dimmed{opacity:.6;pointer-events:none}`,
    `.kpi{display:flex;align-items:center;gap:12px;border:1px solid #e5e7eb;background:#fff;border-radius:12px;padding:10px 12px;cursor:pointer;transition:box-shadow .15s ease,transform .15s ease}`,
    `.kpi:hover{box-shadow:0 6px 18px rgba(0,0,0,.06);transform:translateY(-1px)}`,
    `.kpi-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;color:#fff}`,
    `.kpi-primary{background:linear-gradient(135deg,#6366f1,#8b5cf6)}`,
    `.kpi-success{background:linear-gradient(135deg,#10b981,#059669)}`,
    `.kpi-warning{background:linear-gradient(135deg,#f59e0b,#d97706)}`,
    `.kpi-danger{background:linear-gradient(135deg,#ef4444,#dc2626)}`,
    `.kpi-info{display:flex;flex-direction:column}`,
    `.kpi-label{font-size:12px;color:#6b7280}`,
    `.kpi-value{font-size:22px;font-weight:800;color:#111827;letter-spacing:-0.3px}`,
    `.combo-card{border-radius:16px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -1px rgba(0,0,0,.06);transition:box-shadow .3s ease}`,
    `.combo-card:hover{box-shadow:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -2px rgba(0,0,0,.05)}`,
    `.combo-card.dimmed{opacity:.6;pointer-events:none}`,
    `.three-column-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;padding:14px}`,
    `.section-title{display:flex;align-items:center;gap:8px;font-weight:600;color:#111827;margin-bottom:12px;font-size:14px;text-transform:uppercase;letter-spacing:0.5px}`,
    `.section-title mat-icon{color:#6366f1;font-size:18px}`,
    `.activity-list{display:flex;flex-direction:column}`,
    `.activity{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #f1f5f9}`,
    `.activity:last-child{border-bottom:none}`,
    `.activity-badge{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#eef2ff;color:#6366f1}`,
    `.activity .title{font-weight:500;color:#1f2937}`,
    `.activity .meta{font-size:12px;color:#6b7280}`,
    `.no-activity{text-align:center;padding:20px;color:#6b7280}`,
    `.no-activity mat-icon{font-size:32px;color:#d1d5db;margin-bottom:8px}`,
    `.no-activity p{margin:0 0 4px;font-size:14px;font-weight:500}`,
    `.no-activity small{margin:0;font-size:12px;color:#9ca3af}`,
    `.quick-grid{display:grid;grid-template-columns:1fr;gap:8px;margin-bottom:16px}`,
    `.quick{display:flex;align-items:center;gap:12px;border:1px solid #e5e7eb;border-radius:12px;padding:12px;color:#111827;text-decoration:none;transition:all .2s ease;background:#fff;font-weight:500}`,
    `.quick.primary{border-left:4px solid #6366f1;background:linear-gradient(135deg,#f8fafc,#ffffff)}`,
    `.quick-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;background:#eef2ff;color:#6366f1;flex-shrink:0}`,
    `.quick-icon mat-icon{font-size:20px}`,
    `.quick-content{display:flex;flex-direction:column;gap:2px;flex:1}`,
    `.quick-title{font-weight:600;font-size:14px;color:#111827}`,
    `.quick-subtitle{font-size:12px;color:#6b7280}`,
    `.quick:hover{background:linear-gradient(135deg,#f0f4ff,#eef2ff);border-color:#6366f1;transform:translateY(-1px);box-shadow:0 4px 12px rgba(99,102,241,.15)}`,
    `.quick-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}`,
    `.stat-item{display:flex;align-items:center;gap:8px;padding:8px;border-radius:8px;background:#f8fafc;border:1px solid #e5e7eb}`,
    `.stat-icon{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;color:#fff;font-size:14px}`,
    `.stat-icon.pending{background:linear-gradient(135deg,#f59e0b,#d97706)}`,
    `.stat-icon.approved{background:linear-gradient(135deg,#10b981,#059669)}`,
    `.stat-icon.rejected{background:linear-gradient(135deg,#ef4444,#dc2626)}`,
    `.stat-info{display:flex;flex-direction:column;gap:1px}`,
    `.stat-value{font-weight:700;font-size:14px;color:#111827}`,
    `.stat-label{font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px}`,
    `.quick-tips{border:1px solid #e5e7eb;border-radius:8px;background:#f0f9ff;overflow:hidden}`,
    `.tip-header{display:flex;align-items:center;gap:6px;padding:8px 12px;background:#e0f2fe;border-bottom:1px solid #bae6fd;font-weight:600;font-size:12px;color:#0c4a6e;text-transform:uppercase;letter-spacing:0.5px}`,
    `.tip-header mat-icon{font-size:16px;color:#0284c7}`,
    `.tip-content{display:flex;flex-direction:column;gap:6px;padding:8px 12px}`,
    `.tip-item{display:flex;align-items:center;gap:6px;font-size:11px;color:#0c4a6e;line-height:1.3}`,
    `.tip-item mat-icon{font-size:14px;color:#0284c7;flex-shrink:0}`,
    `.comparison-count{font-size:12px;color:#6b7280;font-weight:400}`,
    `.filter-row{display:flex;gap:8px;margin-bottom:12px;align-items:center}`,
    `.category-field{flex:1}`,
    `.clear-filter-btn{color:#6b7280;transition:color .2s ease}`,
    `.clear-filter-btn:hover:not(:disabled){color:#ef4444}`,
    `.clear-filter-btn:disabled{opacity:.5;cursor:not-allowed}`,
    `.compact-comparisons{display:flex;flex-direction:column;gap:12px;max-height:400px;overflow-y:auto}`,
    `.comparison-item{border:1px solid #e5e7eb;border-radius:10px;padding:12px;background:#fff;transition:box-shadow .2s ease}`,
    `.comparison-item:hover{box-shadow:0 4px 12px rgba(0,0,0,.1)}`,
    `.comparison-header{margin-bottom:8px}`,
    `.comparison-title{font-weight:600;font-size:13px;color:#111827;margin-bottom:2px}`,
    `.comparison-category{font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px}`,
    `.comparison-images{display:flex;align-items:center;gap:8px;margin-bottom:8px}`,
    `.image-container{position:relative;flex:1;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}`,
    `.image-container:hover{transform:translateY(-2px);box-shadow:0 4px 12px rgba(0,0,0,.15)}`,
    `.image-container img{width:100%;height:80px;object-fit:cover;display:block;transition:opacity .2s ease}`,
    `.image-container:hover img{opacity:.9}`,
    `.image-overlay{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s ease;border-radius:6px}`,
    `.image-container:hover .image-overlay{opacity:1}`,
    `.image-overlay mat-icon{color:#fff;font-size:20px}`,
    `.image-badge{position:absolute;top:4px;left:4px;padding:2px 6px;border-radius:4px;font-size:9px;font-weight:600;color:#fff;text-transform:uppercase;letter-spacing:0.3px}`,
    `.fake-badge{background:linear-gradient(135deg,#ef4444,#dc2626)}`,
    `.real-badge{background:linear-gradient(135deg,#10b981,#059669)}`,
    `.vs-divider{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-size:12px;flex-shrink:0}`,
    `.comparison-notes{display:flex;align-items:flex-start;gap:4px;padding:6px 8px;background:#f0f9ff;border-radius:6px;border-left:2px solid #0ea5e9}`,
    `.comparison-notes mat-icon{color:#0ea5e9;font-size:12px;margin-top:1px}`,
    `.comparison-notes span{font-size:10px;color:#0c4a6e;line-height:1.3}`,
    `.compact-pagination{margin-top:12px;display:flex;justify-content:center}`,
    `.compact-pagination mat-paginator{background:transparent}`,
    `.no-comparisons{text-align:center;padding:20px;color:#6b7280}`,
    `.no-comparisons mat-icon{font-size:32px;color:#d1d5db;margin-bottom:8px}`,
    `.no-comparisons p{margin:0;font-size:12px}`,
    `.image-modal{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;z-index:1000;backdrop-filter:blur(4px)}`,
    `.modal-content{background:#fff;border-radius:12px;max-width:90vw;max-height:90vh;overflow:hidden;box-shadow:0 20px 25px -5px rgba(0,0,0,.1),0 10px 10px -5px rgba(0,0,0,.04)}`,
    `.modal-header{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #e5e7eb;background:#f8fafc}`,
    `.modal-header h3{margin:0;font-size:18px;font-weight:600;color:#111827}`,
    `.close-btn{color:#6b7280;transition:color .2s ease}`,
    `.close-btn:hover{color:#ef4444}`,
    `.modal-body{padding:20px;display:flex;align-items:center;justify-content:center}`,
    `.modal-image{max-width:100%;max-height:70vh;object-fit:contain;border-radius:8px;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)}`,
    `@media (max-width: 1024px){.three-column-grid{grid-template-columns:1fr 1fr;gap:16px}.kpi-row{grid-template-columns:1fr 1fr}.compact-comparisons{max-height:300px}}`,
    `@media (max-width: 768px){.three-column-grid{grid-template-columns:1fr;gap:20px}.quick-grid{grid-template-columns:1fr}.quick-stats{grid-template-columns:1fr}.comparison-images{flex-direction:column;gap:6px}.vs-divider{transform:rotate(90deg)}.compact-comparisons{max-height:250px}}`
  ],
  standalone: false
})
export class UserDashboardComponent implements OnInit {
  userName = 'Jane Doe';
  myFlagsCount = 5;
  approvedFlagsCount = 3;
  pendingFlagsCount = 2;
  rejectedFlagsCount = 0;
  totalActivities = 127;
  successRate = 85;
  loading = false;
  notices: any[] = [];
  comparisons: any[] = [];
  categoryOptions: string[] = ['Payslip', 'Bank Document', 'Confirmation Letter', 'Other'];
  filteredCategories: string[] = this.categoryOptions;
  selectedCategory = '';
  
  // Pagination for comparisons
  comparisonsPageIndex = 0;
  comparisonsPageSize = 8;
  comparisonsTotal = 0;
  paginatedComparisons: any[] = [];
  
  // Image modal properties
  showImageModal = false;
  modalImageUrl = '';
  modalTitle = '';
  
  // Debug flag to show all items temporarily
  showAllComparisons = false;

  recentActivity: any[] = [];

  chartData = [
    { value: 45, color: '#667eea' },
    { value: 72, color: '#764ba2' },
    { value: 58, color: '#f093fb' },
    { value: 89, color: '#f5576c' },
    { value: 64, color: '#4facfe' },
    { value: 78, color: '#00f2fe' },
    { value: 92, color: '#43e97b' }
  ];

  chartLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  constructor(private http: HttpClient, private cfg: AppConfigService, private router: Router) {}

  ngOnInit(): void {
    // Initialize pagination
    this.updatePaginatedComparisons();
    
    // Wait for config to be loaded before making API calls
    if (this.cfg.snapshot?.apiBaseUrl) {
    this.loadUserStats();
      this.fetchRecentActivity();
    } else {
      // If config not ready, wait a bit and try again
      setTimeout(() => this.ngOnInit(), 100);
    }
  }

  loadUserStats() {
    if (!this.cfg.snapshot?.apiBaseUrl) {
      console.warn('API base URL not available yet');
      return;
    }
    const base = this.cfg.snapshot.apiBaseUrl;
    this.loading = true;
    this.http.get<any>(`${base}/flags/mine/counts`).subscribe({
      next: (r) => {
        this.myFlagsCount = r.total || 0;
        this.approvedFlagsCount = r.approved || 0;
        this.pendingFlagsCount = r.pending || 0;
        this.rejectedFlagsCount = r.rejected || 0;
        this.fetchNotices();
      },
      error: () => {
        this.fetchNotices();
      }
    });
  }

  fetchRecentActivity() {
    if (!this.cfg.snapshot?.apiBaseUrl) {
      console.warn('API base URL not available yet');
      return;
    }

    const base = this.cfg.snapshot.apiBaseUrl;
    
    this.http.get<any>(`${base}/flags/recent-activity`).subscribe({
      next: (data) => {
        console.log('Received recent activity data:', data);
        this.recentActivity = data || [];
      },
      error: (error) => {
        console.error('Error fetching recent activity:', error);
        // Fallback to empty array if API fails
        this.recentActivity = [];
      }
    });
  }

  fetchNotices() {
    if (!this.cfg.snapshot?.apiBaseUrl) {
      console.warn('API base URL not available yet');
      this.fetchComparisons();
      return;
    }
    const base = this.cfg.snapshot.apiBaseUrl;
    this.http.get<any>(`${base}/notices`).subscribe({
      next: (n) => {
        this.notices = n.notices || [];
        this.fetchComparisons();
      },
      error: () => {
        this.fetchComparisons();
      }
    });
  }

  fetchComparisons() {
    if (!this.cfg.snapshot?.apiBaseUrl) {
      console.warn('API base URL not available yet');
      return;
    }
    const base = this.cfg.snapshot.apiBaseUrl;
    const params: any = {};
    if (this.selectedCategory) {
      // map friendly names to API categories
      const map: any = { 'Payslip': 'Payslip', 'Bank Document': 'BankDoc', 'Confirmation Letter': 'ConfirmationLetter', 'Other': 'Other' };
      params.category = map[this.selectedCategory] || this.selectedCategory;
    }
    this.http.get<any>(`${base}/comparisons`, { params }).subscribe({
      next: (r) => {
        this.comparisons = r.items || [];
        this.comparisonsTotal = this.comparisons.length;
        this.updatePaginatedComparisons();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  updatePaginatedComparisons() {
    const startIndex = this.comparisonsPageIndex * this.comparisonsPageSize;
    const endIndex = startIndex + this.comparisonsPageSize;
    this.paginatedComparisons = this.comparisons.slice(startIndex, endIndex);
    console.log('Updated paginated comparisons:', {
      total: this.comparisons.length,
      pageIndex: this.comparisonsPageIndex,
      pageSize: this.comparisonsPageSize,
      paginated: this.paginatedComparisons.length,
      items: this.paginatedComparisons
    });
  }

  onComparisonsPageChange(event: any) {
    this.comparisonsPageIndex = event.pageIndex;
    this.comparisonsPageSize = event.pageSize;
    this.updatePaginatedComparisons();
  }

  clearFilter() {
    this.selectedCategory = '';
    this.filteredCategories = this.categoryOptions;
    this.comparisonsPageIndex = 0;
    this.fetchComparisons();
  }

  openImageModal(imagePath: string, title: string) {
    this.modalImageUrl = this.resolveImage(imagePath);
    this.modalTitle = title;
    this.showImageModal = true;
  }

  closeImageModal() {
    this.showImageModal = false;
    this.modalImageUrl = '';
    this.modalTitle = '';
  }

  resolveImage(pathOrUrl: string): string {
    if (!pathOrUrl) return '';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
    const api = this.cfg.snapshot?.apiBaseUrl || '';
    const origin = api.replace(/\/?api\/?$/, '');
    const fullUrl = `${origin}/uploads/${pathOrUrl}`;
    console.log('Resolving image:', pathOrUrl, '->', fullUrl);
    return fullUrl;
  }

  onFilterInput(e: Event) {
    const value = (e.target as HTMLInputElement).value || '';
    this.selectedCategory = value;
    const v = value.toLowerCase();
    this.filteredCategories = this.categoryOptions.filter(c => c.toLowerCase().includes(v));
  }

  onCategorySelected(value: string) {
    this.selectedCategory = value;
    this.filteredCategories = this.categoryOptions;
    this.comparisonsPageIndex = 0; // Reset to first page when filtering
    this.loading = true;
    this.fetchComparisons();
  }

  navigateToMyFlags(filter?: string) {
    if (filter) {
      this.router.navigate(['/fraud/myflags'], { queryParams: { status: filter } });
    } else {
      this.router.navigate(['/fraud/myflags']);
    }
  }

  getActivityColor(type: string): string {
    const colors: { [key: string]: string } = {
      submission: '#667eea',
      approval: '#10b981',
      alert: '#f59e0b',
      update: '#6366f1'
    };
    return colors[type] || '#6b7280';
  }
}


