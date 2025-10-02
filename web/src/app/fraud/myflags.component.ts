import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppConfigService } from '../core/services/app-config.service';
import { TableColumn } from '../shared/shared.module';

@Component({
  selector: 'app-myflags',
  template: `
  <div class="my-flags">
    <div class="page-header">
      <h1>My Fraud Reports</h1>
      <p>Track and manage your submitted fraud reports</p>
    </div>

    <!-- Statistics Cards -->
    <div class="stats-grid">
      <mat-card class="stat-card pending">
        <mat-card-content class="stat-content">
          <div class="stat-icon">
            <mat-icon>schedule</mat-icon>
          </div>
          <div class="stat-info">
          <div class="stat-number">{{pendingCount}}</div>
            <div class="stat-label">Pending Review</div>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="stat-card approved">
        <mat-card-content class="stat-content">
          <div class="stat-icon">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-info">
          <div class="stat-number">{{approvedCount}}</div>
          <div class="stat-label">Approved</div>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="stat-card rejected">
        <mat-card-content class="stat-content">
          <div class="stat-icon">
            <mat-icon>cancel</mat-icon>
          </div>
          <div class="stat-info">
          <div class="stat-number">{{rejectedCount}}</div>
          <div class="stat-label">Rejected</div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>

    <!-- Professional Table -->
    <app-professional-table
      [dataSource]="flags"
      [displayedColumns]="tableColumns"
      [loading]="loading"
      [selectable]="false"
      [showPagination]="true"
      [pageSize]="10"
      [totalCount]="totalCount"
      [emptyStateIcon]="'flag'"
      [emptyStateTitle]="'No fraud reports found'"
      [emptyStateDescription]="'You have not submitted any fraud reports yet. Click the button below to report a fraudster.'"
      (refreshData)="loadFlags()">

      <!-- Empty State Actions -->
      <div empty-state-actions>
        <button mat-raised-button color="primary" routerLink="/fraud/flag">
          <mat-icon>add</mat-icon>
          Report Fraudster
        </button>
      </div>

      <!-- Row Actions -->
      <ng-template row-actions let-flag>
        <button
          mat-icon-button
          matTooltip="View Details"
          [routerLink]="['/fraud/details', flag.fraudster_id_number]">
          <mat-icon>visibility</mat-icon>
        </button>
        <button
          mat-icon-button
          matTooltip="Edit Report"
          *ngIf="flag.status === 'PENDING'"
          (click)="editReport(flag)">
          <mat-icon>edit</mat-icon>
        </button>
      </ng-template>
    </app-professional-table>
  </div>
  `,
  styles: [`
    .my-flags {
      padding: var(--space-lg);
      max-width: var(--container-max-width);
      margin: 0 auto;
    }

    .page-header {
      margin-bottom: var(--space-2xl);
      text-align: center;
    }

    .page-header h1 {
      font-size: var(--text-4xl);
      font-weight: 700;
      color: var(--primary-dark);
      margin-bottom: var(--space-sm);
    }

    .page-header p {
      font-size: var(--text-lg);
      color: rgba(0, 0, 0, 0.6);
      margin: 0;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: var(--space-lg);
      margin-bottom: var(--space-2xl);
    }

    .stat-card {
      border-radius: var(--border-radius);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
    }

    .stat-content {
      display: flex;
      align-items: center;
      padding: var(--space-lg) !important;
    }

    .stat-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      margin-right: var(--space-lg);
      font-size: 24px;
    }

    .pending .stat-icon { background: rgba(255, 152, 0, 0.1); color: #ff9800; }
    .approved .stat-icon { background: rgba(76, 175, 80, 0.1); color: #4caf50; }
    .rejected .stat-icon { background: rgba(244, 67, 54, 0.1); color: #f44336; }

    .stat-info {
      flex: 1;
    }

    .stat-number {
      font-size: 2.5rem;
      font-weight: 700;
      line-height: 1;
      margin-bottom: var(--space-xs);
    }

    .pending .stat-number { color: #ff9800; }
    .approved .stat-number { color: #4caf50; }
    .rejected .stat-number { color: #f44336; }

    .stat-label {
      font-size: var(--text-base);
      font-weight: 500;
      color: rgba(0, 0, 0, 0.7);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .my-flags {
        padding: var(--space-md);
      }

      .page-header h1 {
        font-size: var(--text-3xl);
      }

      .stats-grid {
        grid-template-columns: 1fr;
        gap: var(--space-md);
      }

      .stat-content {
        padding: var(--space-md) !important;
      }

      .stat-icon {
        width: 48px;
        height: 48px;
        font-size: 20px;
        margin-right: var(--space-md);
      }

      .stat-number {
        font-size: 2rem;
      }
    }
  `],
  standalone: false
})
export class MyFlagsComponent implements OnInit {
  flags: any[] = [];
  pendingCount = 0;
  approvedCount = 0;
  rejectedCount = 0;
  totalCount = 0;
  loading = false;

  tableColumns: TableColumn[] = [
    { key: 'id', label: 'Report ID', sortable: true, width: '100px' },
    { key: 'fraudster_id_number', label: 'ID Number', sortable: true, width: '150px' },
    { key: 'fullName', label: 'Full Name', sortable: true, width: '200px' },
    { key: 'reason', label: 'Reason', sortable: true },
    { key: 'status', label: 'Status', sortable: true, width: '120px' },
    { key: 'created_at', label: 'Submitted', sortable: true, width: '140px' }
  ];

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadFlags();
  }

  loadFlags() {
    this.loading = true;
    const base = this.cfg.snapshot!.apiBaseUrl;

    // Get user's flags with pagination
    this.http.get<any>(`${base}/flags/my-flags`, {
      params: { page: 1, limit: 50 }
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.flags = response.flags || [];
        this.totalCount = response.total || this.flags.length;
      this.calculateStats();
      },
      error: (error) => {
        this.loading = false;
        const message = error.error?.message || 'Failed to load fraud reports';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  calculateStats() {
    this.pendingCount = this.flags.filter(f => f.status === 'PENDING').length;
    this.approvedCount = this.flags.filter(f => f.status === 'APPROVED').length;
    this.rejectedCount = this.flags.filter(f => f.status === 'REJECTED').length;
  }

  editReport(flag: any) {
    // Navigate to edit form or open edit dialog
    this.snackBar.open('Edit functionality coming soon!', 'Close', { duration: 3000 });
  }
}
