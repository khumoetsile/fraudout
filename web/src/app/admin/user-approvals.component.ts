import { Component, OnInit, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { AppConfigService } from '../core/services/app-config.service';
import { TableColumn } from '../shared/shared.module';

@Component({
  selector: 'app-user-approvals',
  template: `
  <div class="user-approvals">
    <div class="page-header">
      <h1>User Management</h1>
      <p>Review and approve user registration requests</p>
    </div>

    <!-- Status Filter Tabs -->
    <div class="filter-tabs">
      <button
        mat-flat-button
        [class.active]="currentStatus === 'PENDING'"
        (click)="loadUsers('PENDING')"
        class="filter-tab">
        <mat-icon>schedule</mat-icon>
        Pending ({{ pendingCount }})
      </button>
      <button
        mat-flat-button
        [class.active]="currentStatus === 'APPROVED'"
        (click)="loadUsers('APPROVED')"
        class="filter-tab">
        <mat-icon>check_circle</mat-icon>
        Approved ({{ approvedCount }})
      </button>
      <button
        mat-flat-button
        [class.active]="currentStatus === 'REJECTED'"
        (click)="loadUsers('REJECTED')"
        class="filter-tab">
        <mat-icon>cancel</mat-icon>
        Rejected ({{ rejectedCount }})
      </button>
    </div>

    <!-- Professional Table -->
    <app-professional-table
      [dataSource]="users"
      [displayedColumns]="tableColumns"
      [loading]="loading"
      [selectable]="false"
      [showPagination]="true"
      [pageSize]="10"
      [totalCount]="totalCount"
      [emptyStateIcon]="'people'"
      [emptyStateTitle]="'No users found'"
      [emptyStateDescription]="'No users match the current filter criteria.'"
      (refreshData)="loadUsers(currentStatus)">

      <!-- Empty State Actions -->
      <div empty-state-actions>
        <button mat-raised-button color="primary" (click)="loadUsers('PENDING')">
          <mat-icon>refresh</mat-icon>
          Refresh List
        </button>
      </div>

      <!-- Row Actions -->
      <ng-template row-actions let-user>
        <button
          mat-icon-button
          matTooltip="View Details"
          (click)="viewUserDetails(user)">
          <mat-icon>visibility</mat-icon>
        </button>

        <ng-container *ngIf="user.status === 'PENDING'">
          <button
            mat-icon-button
            matTooltip="Approve User"
            class="approve-btn"
            (click)="approveUser(user)">
            <mat-icon>check</mat-icon>
          </button>
          <button
            mat-icon-button
            matTooltip="Reject User"
            class="reject-btn"
            (click)="rejectUser(user)">
            <mat-icon>close</mat-icon>
          </button>
        </ng-container>

        <ng-container *ngIf="user.status === 'APPROVED'">
          <button
            mat-icon-button
            matTooltip="Suspend User"
            class="warn-btn"
            (click)="suspendUser(user)">
            <mat-icon>pause</mat-icon>
          </button>
        </ng-container>

        <ng-container *ngIf="user.status === 'REJECTED'">
          <button
            mat-icon-button
            matTooltip="Re-approve User"
            class="approve-btn"
            (click)="approveUser(user)">
            <mat-icon>undo</mat-icon>
          </button>
        </ng-container>
      </ng-template>
    </app-professional-table>
  </div>
  `,
  styles: [`
    .user-approvals {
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

    .filter-tabs {
      display: flex;
      gap: var(--space-md);
      margin-bottom: var(--space-xl);
      padding: var(--space-sm);
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(10px);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow-sm);
    }

    .filter-tab {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-md) var(--space-lg);
      border-radius: var(--border-radius);
      transition: all 0.3s ease;
    }

    .filter-tab:not(.active) {
      background: transparent;
      color: rgba(0, 0, 0, 0.6);
    }

    .filter-tab.active {
      background: var(--primary);
      color: white;
      box-shadow: var(--shadow-md);
    }

    .approve-btn { color: var(--success); }
    .reject-btn { color: var(--warn); }
    .warn-btn { color: #ff9800; }

    /* Responsive */
    @media (max-width: 768px) {
      .user-approvals {
        padding: var(--space-md);
      }

      .page-header h1 {
        font-size: var(--text-3xl);
      }

      .filter-tabs {
        flex-direction: column;
        align-items: stretch;
      }

      .filter-tab {
        justify-content: center;
      }
    }
  `],
  standalone: false
})
export class UserApprovalsComponent implements OnInit {
  users: any[] = [];
  currentStatus = 'PENDING';
  loading = false;
  totalCount = 0;
  pendingCount = 0;
  approvedCount = 0;
  rejectedCount = 0;

  tableColumns: TableColumn[] = [
    { key: 'id', label: 'User ID', sortable: true, width: '100px' },
    { key: 'fullName', label: 'Full Name', sortable: true, width: '200px' },
    { key: 'email', label: 'Email', sortable: true, width: '250px' },
    { key: 'company', label: 'Company', sortable: true },
    { key: 'location', label: 'Location', sortable: true, width: '150px' },
    { key: 'status', label: 'Status', sortable: true, width: '120px' },
    { key: 'created_at', label: 'Registered', sortable: true, width: '140px' }
  ];

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadUsers('PENDING');
  }

  loadUsers(status: string) {
    this.loading = true;
    this.currentStatus = status;
    const base = this.cfg.snapshot!.apiBaseUrl;

    this.http.get<any>(`${base}/admin/users`, {
      params: { status, page: 1, limit: 50 }
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.users = response.users || [];
        this.totalCount = response.total || this.users.length;
        this.updateCounts();
      },
      error: (error) => {
        this.loading = false;
        const message = error.error?.message || 'Failed to load users';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  updateCounts() {
    this.pendingCount = this.users.filter(u => u.status === 'PENDING').length;
    this.approvedCount = this.users.filter(u => u.status === 'APPROVED').length;
    this.rejectedCount = this.users.filter(u => u.status === 'REJECTED').length;
  }

  approveUser(user: any) {
    const dialogRef = this.dialog.open(ApprovalDialogComponent, {
      data: {
        title: 'Approve User',
        message: `Are you sure you want to approve ${user.first_name} ${user.last_name}?`,
        type: 'approve',
        user: user
      },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performApproval(user.id, 'approve', result.reason);
      }
    });
  }

  rejectUser(user: any) {
    const dialogRef = this.dialog.open(ApprovalDialogComponent, {
      data: {
        title: 'Reject User',
        message: `Why are you rejecting ${user.first_name} ${user.last_name}?`,
        type: 'reject',
        user: user,
        requireReason: true
      },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performApproval(user.id, 'reject', result.reason);
      }
    });
  }

  suspendUser(user: any) {
    const dialogRef = this.dialog.open(ApprovalDialogComponent, {
      data: {
        title: 'Suspend User',
        message: `Are you sure you want to suspend ${user.first_name} ${user.last_name}? They will lose access until unsuspended.`,
        type: 'suspend',
        user: user,
        requireReason: true
      },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performApproval(user.id, 'suspend', result.reason);
      }
    });
  }

  viewUserDetails(user: any) {
    const dialogRef = this.dialog.open(UserDetailsDialogComponent, {
      data: user,
      width: '600px'
    });
  }

  private performApproval(userId: number, action: string, reason?: string) {
    const base = this.cfg.snapshot!.apiBaseUrl;

    this.http.patch(`${base}/admin/users/${userId}/${action}`, {
      reason: reason || 'No reason provided'
    }).subscribe({
      next: () => {
        const actionText = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended';
        this.snackBar.open(`User ${actionText} successfully`, 'Close', { duration: 3000 });
        this.loadUsers(this.currentStatus);
      },
      error: (error) => {
        const message = error.error?.message || `Failed to ${action} user`;
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }
}

// Approval Dialog Component
@Component({
  template: `
  <div class="approval-dialog">
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p>{{ data.message }}</p>

      <mat-form-field *ngIf="data.requireReason" appearance="outline" class="w-full">
        <mat-label>Reason (Optional)</mat-label>
        <textarea
          matInput
          [(ngModel)]="reason"
          placeholder="Provide a reason for this action..."
          rows="3"
          maxlength="500"></textarea>
        <mat-hint align="end">{{ reason?.length || 0 }}/500 characters</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button
        mat-raised-button
        [color]="data.type === 'approve' ? 'primary' : 'warn'"
        [mat-dialog-close]="{ reason: reason }"
        [disabled]="data.requireReason && !reason.trim()">
        {{ data.type === 'approve' ? 'Approve' : data.type === 'reject' ? 'Reject' : 'Suspend' }}
      </button>
    </mat-dialog-actions>
  </div>
  `,
  styles: [`
    .approval-dialog {
      padding: var(--space-md);
    }

    .w-full {
      width: 100%;
      margin-top: var(--space-lg);
    }
  `],
  standalone: false
})
export class ApprovalDialogComponent {
  reason = '';

  constructor(public dialogRef: MatDialogRef<ApprovalDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {}
}

// User Details Dialog Component
@Component({
  template: `
  <div class="user-details-dialog">
    <h2 mat-dialog-title>User Details</h2>
    <mat-dialog-content>
      <div class="user-info">
        <div class="info-section">
          <h3>Personal Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <label>Full Name:</label>
              <span>{{ data.first_name }} {{ data.last_name }}</span>
            </div>
            <div class="info-item">
              <label>Email:</label>
              <span>{{ data.email }}</span>
            </div>
            <div class="info-item" *ngIf="data.phone">
              <label>Phone:</label>
              <span>{{ data.phone }}</span>
            </div>
          </div>
        </div>

        <div class="info-section">
          <h3>Company Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <label>Company:</label>
              <span>{{ data.company || 'Not provided' }}</span>
            </div>
            <div class="info-item">
              <label>Location:</label>
              <span>{{ data.location || 'Not provided' }}</span>
            </div>
          </div>
        </div>

        <div class="info-section">
          <h3>Account Status</h3>
          <div class="status-info">
            <mat-chip [class]="'status-' + data.status?.toLowerCase()">
              {{ data.status || 'Unknown' }}
            </mat-chip>
            <span class="status-date">
              Registered: {{ data.created_at ? (data.created_at | date:'medium') : 'Unknown' }}
            </span>
          </div>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  </div>
  `,
  styles: [`
    .user-details-dialog {
      padding: var(--space-md);
      min-width: 500px;
    }

    .info-section {
      margin-bottom: var(--space-xl);
    }

    .info-section h3 {
      color: var(--primary-dark);
      margin-bottom: var(--space-md);
      font-size: var(--text-lg);
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-md);
    }

    .info-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }

    .info-item label {
      font-weight: 600;
      color: rgba(0, 0, 0, 0.6);
      font-size: var(--text-sm);
    }

    .info-item span {
      color: rgba(0, 0, 0, 0.8);
    }

    .status-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }

    .status-date {
      color: rgba(0, 0, 0, 0.6);
      font-size: var(--text-sm);
    }

    .status-pending {
      background: #fff3e0;
      color: #e65100;
    }

    .status-approved {
      background: #e8f5e8;
      color: #2e7d32;
    }

    .status-rejected {
      background: #ffebee;
      color: #c62828;
    }

    @media (max-width: 768px) {
      .info-grid {
        grid-template-columns: 1fr;
      }

      .user-details-dialog {
        min-width: 300px;
      }
    }
  `],
  standalone: false
})
export class UserDetailsDialogComponent {
  constructor(public dialogRef: MatDialogRef<UserDetailsDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {}
}


