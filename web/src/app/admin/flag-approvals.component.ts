import { Component, OnInit, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AppConfigService } from '../core/services/app-config.service';
import { TableColumn } from '../shared/shared.module';

@Component({
  selector: 'app-flag-approvals',
  template: `
  <div class="flag-approvals">
    <div class="page-header">
      <h1>Fraud Report Reviews</h1>
      <p>Review and approve fraud reports submitted by users</p>
    </div>

    <!-- Status Filter Tabs -->
    <div class="filter-tabs">
      <button
        mat-flat-button
        [class.active]="currentStatus === 'PENDING'"
        (click)="loadFlags('PENDING')"
        class="filter-tab">
        <mat-icon>schedule</mat-icon>
        Pending ({{ pendingCount }})
      </button>
      <button
        mat-flat-button
        [class.active]="currentStatus === 'APPROVED'"
        (click)="loadFlags('APPROVED')"
        class="filter-tab">
        <mat-icon>check_circle</mat-icon>
        Approved ({{ approvedCount }})
      </button>
      <button
        mat-flat-button
        [class.active]="currentStatus === 'REJECTED'"
        (click)="loadFlags('REJECTED')"
        class="filter-tab">
        <mat-icon>cancel</mat-icon>
        Rejected ({{ rejectedCount }})
      </button>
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
      [emptyStateDescription]="'No reports match the current filter criteria.'"
      (refreshData)="loadFlags(currentStatus)">

      <!-- Empty State Actions -->
      <div empty-state-actions>
        <button mat-raised-button color="primary" (click)="loadFlags('PENDING')">
          <mat-icon>refresh</mat-icon>
          Refresh List
        </button>
      </div>

      <!-- Row Actions -->
      <ng-template #rowActions let-flag>
        <button
          mat-icon-button
          matTooltip="View Report Details"
          (click)="viewFlagDetails(flag)">
          <mat-icon>visibility</mat-icon>
        </button>

        <ng-container *ngIf="flag.status === 'PENDING'">
          <button
            mat-icon-button
            matTooltip="Approve Report"
            class="approve-btn"
            (click)="approveFlag(flag)">
            <mat-icon>check</mat-icon>
          </button>
          <button
            mat-icon-button
            matTooltip="Reject Report"
            class="reject-btn"
            (click)="rejectFlag(flag)">
            <mat-icon>close</mat-icon>
          </button>
        </ng-container>

        <ng-container *ngIf="flag.status === 'APPROVED'">
          <button
            mat-icon-button
            matTooltip="Download Documents"
            (click)="downloadDocuments(flag)">
            <mat-icon>download</mat-icon>
          </button>
        </ng-container>

        <ng-container *ngIf="flag.status === 'REJECTED'">
          <button
            mat-icon-button
            matTooltip="Re-approve Report"
            class="approve-btn"
            (click)="approveFlag(flag)">
            <mat-icon>undo</mat-icon>
          </button>
        </ng-container>
      </ng-template>
    </app-professional-table>
  </div>
  `,
  styles: [`
    .flag-approvals {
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
      background: var(--warn);
      color: white;
      box-shadow: var(--shadow-md);
    }

    .approve-btn { color: var(--success); }
    .reject-btn { color: var(--warn); }

    /* Responsive */
    @media (max-width: 768px) {
      .flag-approvals {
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
export class FlagApprovalsComponent implements OnInit {
  flags: any[] = [];
  currentStatus = 'PENDING';
  loading = false;
  totalCount = 0;
  pendingCount = 0;
  approvedCount = 0;
  rejectedCount = 0;

  tableColumns: TableColumn[] = [
    { key: 'id', label: 'Report ID', sortable: true, width: '100px' },
    { key: 'fraudster_id_number', label: 'ID Number', sortable: true, width: '150px' },
    { key: 'fullName', label: 'Full Name', sortable: true, width: '200px' },
    { key: 'reason', label: 'Reason', sortable: true },
    { key: 'status', label: 'Status', sortable: true, width: '120px' },
    { key: 'createdAt', label: 'Submitted', sortable: true, width: '140px' }
  ];

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadFlags('PENDING');
  }

  loadFlags(status: string) {
    this.loading = true;
    this.currentStatus = status;
    const base = this.cfg.snapshot!.apiBaseUrl;

    this.http.get<any>(`${base}/admin/flags`, {
      params: { status, page: 1, limit: 50 }
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.flags = response.flags || [];
        this.totalCount = response.total || this.flags.length;
        this.updateCounts();
      },
      error: (error) => {
        this.loading = false;
        const message = error.error?.message || 'Failed to load fraud reports';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  updateCounts() {
    this.pendingCount = this.flags.filter(f => f.status === 'PENDING').length;
    this.approvedCount = this.flags.filter(f => f.status === 'APPROVED').length;
    this.rejectedCount = this.flags.filter(f => f.status === 'REJECTED').length;
  }

  approveFlag(flag: any) {
    const dialogRef = this.dialog.open(FlagApprovalDialogComponent, {
      data: {
        title: 'Approve Fraud Report',
        message: `Are you sure you want to approve this fraud report for ID ${flag.fraudster_id_number}?`,
        type: 'approve',
        flag: flag
      },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performFlagApproval(flag.id, 'approve', result.reason);
      }
    });
  }

  rejectFlag(flag: any) {
    const dialogRef = this.dialog.open(FlagApprovalDialogComponent, {
      data: {
        title: 'Reject Fraud Report',
        message: `Why are you rejecting this fraud report for ID ${flag.fraudster_id_number}?`,
        type: 'reject',
        flag: flag,
        requireReason: true
      },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performFlagApproval(flag.id, 'reject', result.reason);
      }
    });
  }

  viewFlagDetails(flag: any) {
    // Navigate to the flag details page
    this.router.navigate(['/admin/flags', flag.id]);
  }

  downloadDocuments(flag: any) {
    this.snackBar.open('Document download functionality coming soon!', 'Close', { duration: 3000 });
  }

  openRejectDialog(flagId: number) {
    const dialogRef = this.dialog.open(RejectDialogComponent, {
      data: { flagId },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performFlagApproval(flagId, 'reject', result.reason);
      }
    });
  }

  private performFlagApproval(flagId: number, action: string, reason?: string) {
    const base = this.cfg.snapshot!.apiBaseUrl;

    this.http.post(`${base}/admin/flags/${flagId}/${action}`, {
      reason: reason || 'No reason provided'
    }).subscribe({
      next: () => {
        const actionText = action === 'approve' ? 'approved' : 'rejected';
        this.snackBar.open(`Fraud report ${actionText} successfully`, 'Close', { duration: 3000 });
        this.loadFlags(this.currentStatus);
      },
      error: (error) => {
        const message = error.error?.message || `Failed to ${action} fraud report`;
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }
}

// Flag Approval Dialog Component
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
          placeholder="Provide a detailed reason for this decision..."
          rows="3"
          maxlength="500"></textarea>
        <mat-hint align="end">{{ reason?.length || 0 }}/500 characters</mat-hint>
      </mat-form-field>

      <div class="dialog-info" *ngIf="data.flag">
        <div class="info-section">
          <h4>Fraudster Information</h4>
          <p><strong>ID Number:</strong> {{ data.flag.fraudster_id_number }}</p>
          <p><strong>Full Name:</strong> {{ data.flag.fullName || 'Not provided' }}</p>
        </div>

        <div class="info-section">
          <h4>Report Details</h4>
          <p><strong>Reason:</strong> {{ data.flag.reason }}</p>
          <p><strong>Priority:</strong>
            <mat-chip [class]="'priority-' + data.flag.priority">
              {{ data.flag.priority | titlecase }}
            </mat-chip>
          </p>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button
        mat-raised-button
        [color]="data.type === 'approve' ? 'primary' : 'warn'"
        [mat-dialog-close]="{ reason: reason }"
        [disabled]="data.requireReason && !reason?.trim()">
        {{ data.type === 'approve' ? 'Approve Report' : 'Reject Report' }}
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

    .dialog-info {
      margin-top: var(--space-lg);
      padding-top: var(--space-lg);
      border-top: 1px solid rgba(0, 0, 0, 0.1);
    }

    .info-section {
      margin-bottom: var(--space-lg);
    }

    .info-section h4 {
      color: var(--primary-dark);
      margin-bottom: var(--space-sm);
      font-size: var(--text-base);
    }

    .priority-high {
      background: #fecaca;
      color: #dc2626;
    }

    .priority-medium {
      background: #fef3c7;
      color: #d97706;
    }

    .priority-low {
      background: #d1fae5;
      color: #059669;
    }
  `],
  standalone: false
})
export class FlagApprovalDialogComponent {
  reason = '';

  constructor(public dialogRef: MatDialogRef<FlagApprovalDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any) {}
}

@Component({
  selector: 'app-flag-details-dialog',
  template: `
  <div class="flag-details-dialog">
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>flag</mat-icon>
          Fraud Report Details
        </h2>
        <button mat-icon-button (click)="dialogRef.close()" class="close-btn">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-dialog-content class="dialog-content">
        <div class="flag-info-grid">
          <!-- Basic Information -->
        <div class="info-section">
            <h3><mat-icon>info</mat-icon>Basic Information</h3>
          <div class="info-grid">
            <div class="info-item">
                <label>Report ID</label>
                <span class="value">{{ data.id }}</span>
            </div>
            <div class="info-item">
                <label>ID Number</label>
                <span class="value">{{ data.idNumber }}</span>
            </div>
            <div class="info-item">
                <label>Full Name</label>
                <span class="value">{{ data.fullName }}</span>
            </div>
            <div class="info-item">
                <label>Status</label>
                <span class="status-badge" [class]="'status-' + data.status.toLowerCase()">
                  {{ data.status }}
                </span>
            </div>
              <div class="info-item">
                <label>Priority</label>
                <span class="priority-badge" [class]="'priority-' + (data.priority?.toLowerCase() || 'medium')">
                  {{ data.priority || 'Medium' }}
                </span>
              </div>
              <div class="info-item">
                <label>Submitted</label>
                <span class="value">{{ formatDate(data.createdAt) }}</span>
              </div>
          </div>
        </div>

          <!-- Reason & Details -->
        <div class="info-section">
            <h3><mat-icon>description</mat-icon>Report Details</h3>
            <div class="reason-section">
              <label>Reason for Flagging</label>
              <div class="reason-content">{{ data.reason || 'No reason provided' }}</div>
            </div>
          </div>

          <!-- Fraudster Details -->
          <div class="info-section" *ngIf="data.fraudsterDetails">
            <h3><mat-icon>person</mat-icon>Fraudster Information</h3>
          <div class="info-grid">
              <div class="info-item" *ngIf="data.fraudsterDetails.phone">
                <label>Phone</label>
                <span class="value">{{ data.fraudsterDetails.phone }}</span>
            </div>
              <div class="info-item" *ngIf="data.fraudsterDetails.email">
                <label>Email</label>
                <span class="value">{{ data.fraudsterDetails.email }}</span>
            </div>
              <div class="info-item" *ngIf="data.fraudsterDetails.address">
                <label>Address</label>
                <span class="value">{{ data.fraudsterDetails.address }}</span>
              </div>
            </div>
          </div>

          <!-- Submitted By -->
          <div class="info-section" *ngIf="data.submittedBy">
            <h3><mat-icon>person_add</mat-icon>Submitted By</h3>
            <div class="info-grid">
            <div class="info-item">
                <label>Name</label>
                <span class="value">{{ data.submittedBy.name }}</span>
            </div>
            <div class="info-item">
                <label>Email</label>
                <span class="value">{{ data.submittedBy.email }}</span>
            </div>
          </div>
        </div>

          <!-- Documents Section -->
        <div class="info-section" *ngIf="data.documents && data.documents.length > 0">
            <h3><mat-icon>attach_file</mat-icon>Submitted Documents ({{ data.documents.length }})</h3>
            <div class="documents-grid">
            <div class="document-item" *ngFor="let doc of data.documents">
                <div class="document-preview" (click)="viewDocument(doc)">
                  <div class="document-icon">
                    <mat-icon>{{ getDocumentIcon(doc.file_type) }}</mat-icon>
              </div>
                  <div class="document-info">
                    <div class="document-name">{{ doc.original_filename }}</div>
                    <div class="document-meta">
                      {{ formatFileSize(doc.file_size) }} • {{ doc.file_type }}
                    </div>
                  </div>
                  <div class="document-actions">
                    <button mat-icon-button (click)="downloadDocument(doc)" matTooltip="Download">
                <mat-icon>download</mat-icon>
              </button>
                    <button mat-icon-button (click)="viewDocument(doc)" matTooltip="View">
                      <mat-icon>visibility</mat-icon>
                    </button>
                  </div>
                </div>
            </div>
          </div>
        </div>

          <!-- Audit Trail -->
          <div class="info-section" *ngIf="data.auditTrail && data.auditTrail.length > 0">
            <h3><mat-icon>history</mat-icon>Audit Trail</h3>
            <div class="audit-trail">
              <div class="audit-item" *ngFor="let audit of data.auditTrail">
                <div class="audit-icon">
                <mat-icon>{{ getAuditIcon(audit.action) }}</mat-icon>
              </div>
              <div class="audit-content">
                <div class="audit-action">{{ audit.action }}</div>
                  <div class="audit-meta">
                    by {{ audit.user_name }} on {{ formatDate(audit.created_at) }}
                </div>
                <div class="audit-reason" *ngIf="audit.reason">{{ audit.reason }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </mat-dialog-content>

      <mat-dialog-actions class="dialog-actions" *ngIf="data.status === 'PENDING'">
        <button mat-button (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="warn" (click)="rejectFlag()">
          <mat-icon>close</mat-icon>
          Reject
        </button>
        <button mat-flat-button color="primary" (click)="approveFlag()">
          <mat-icon>check</mat-icon>
          Approve
      </button>
    </mat-dialog-actions>
  </div>
  `,
  styles: [`
    .flag-details-dialog {
      max-width: 900px;
      width: 100%;
    }

    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px 0;
      border-bottom: 1px solid #e0e0e0;
      margin-bottom: 20px;
    }

    .dialog-header h2 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #333;
    }

    .close-btn {
      color: #666;
    }

    .dialog-content {
      max-height: 70vh;
      overflow-y: auto;
      padding: 0 24px;
    }

    .flag-info-grid {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .info-section {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 16px;
      border: 1px solid #e9ecef;
    }

    .info-section h3 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 16px 0;
      font-size: 16px;
      font-weight: 600;
      color: #495057;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
    }

    .info-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .info-item label {
      font-size: 12px;
      font-weight: 600;
      color: #6c757d;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .info-item .value {
      font-size: 14px;
      color: #212529;
      font-weight: 500;
    }

    .status-badge, .priority-badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-pending {
      background: #fff3cd;
      color: #856404;
    }

    .status-approved {
      background: #d4edda;
      color: #155724;
    }

    .status-rejected {
      background: #f8d7da;
      color: #721c24;
    }

    .priority-high {
      background: #f8d7da;
      color: #721c24;
    }

    .priority-medium {
      background: #fff3cd;
      color: #856404;
    }

    .priority-low {
      background: #d1ecf1;
      color: #0c5460;
    }

    .reason-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .reason-section label {
      font-size: 12px;
      font-weight: 600;
      color: #6c757d;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .reason-content {
      background: white;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid #dee2e6;
      font-size: 14px;
      line-height: 1.5;
      color: #495057;
      min-height: 60px;
    }

    .documents-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 12px;
    }

    .document-item {
      background: white;
      border: 1px solid #dee2e6;
      border-radius: 8px;
      overflow: hidden;
      transition: all 0.2s ease;
    }

    .document-item:hover {
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
      transform: translateY(-1px);
    }

    .document-preview {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      cursor: pointer;
    }

    .document-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: #e9ecef;
      border-radius: 6px;
      color: #6c757d;
    }

    .document-info {
      flex: 1;
      min-width: 0;
    }

    .document-name {
      font-size: 14px;
      font-weight: 500;
      color: #212529;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .document-meta {
      font-size: 12px;
      color: #6c757d;
      margin-top: 2px;
    }

    .document-actions {
      display: flex;
      gap: 4px;
    }

    .audit-trail {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .audit-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px;
      background: white;
      border-radius: 6px;
      border: 1px solid #dee2e6;
    }

    .audit-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #e9ecef;
      color: #6c757d;
      flex-shrink: 0;
    }

    .audit-content {
      flex: 1;
    }

    .audit-action {
      font-size: 14px;
      font-weight: 600;
      color: #212529;
      text-transform: capitalize;
    }

    .audit-meta {
      font-size: 12px;
      color: #6c757d;
      margin-top: 2px;
    }

    .audit-reason {
      font-size: 12px;
      color: #495057;
      margin-top: 4px;
      font-style: italic;
    }

    .dialog-actions {
      padding: 16px 24px;
      border-top: 1px solid #e0e0e0;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    @media (max-width: 768px) {
      .flag-details-dialog {
        max-width: 100vw;
        width: 100vw;
        height: 100vh;
        max-height: 100vh;
      }

      .dialog-content {
        max-height: calc(100vh - 200px);
      }

      .info-grid {
        grid-template-columns: 1fr;
      }

      .documents-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  standalone: false
})
export class FlagDetailsDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<FlagDetailsDialogComponent>, 
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialog: MatDialog,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  getDocumentIcon(type: string): string {
    if (type.includes('pdf')) return 'picture_as_pdf';
    if (type.includes('image')) return 'image';
    return 'insert_drive_file';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  }

  getAuditIcon(action: string): string {
    switch (action.toLowerCase()) {
      case 'approved': return 'check_circle';
      case 'rejected': return 'cancel';
      case 'created': return 'add_circle';
      default: return 'info';
    }
  }

  viewDocument(doc: any) {
    // Open document in new tab or modal
    const api = this.cfg.snapshot?.apiBaseUrl;
    if (!api) {
      this.snackBar.open('Configuration not loaded', 'Close', { duration: 3000 });
      return;
    }
    
    // Extract base URL without /api part for static file serving
    const baseUrl = api.replace('/api', '');
    const url = doc.file_path.startsWith('http') ? doc.file_path : `${baseUrl}/uploads/${doc.file_path}`;
    window.open(url, '_blank');
  }

  downloadDocument(doc: any) {
    const api = this.cfg.snapshot?.apiBaseUrl;
    if (!api) {
      this.snackBar.open('Configuration not loaded', 'Close', { duration: 3000 });
      return;
    }
    
    // Extract base URL without /api part for static file serving
    const baseUrl = api.replace('/api', '');
    const url = doc.file_path.startsWith('http') ? doc.file_path : `${baseUrl}/uploads/${doc.file_path}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.original_filename;
    link.click();
  }

  approveFlag() {
    this.dialogRef.close({ action: 'approve', flagId: this.data.id });
  }

  rejectFlag() {
    this.dialogRef.close({ action: 'reject', flagId: this.data.id });
  }
}

@Component({
  selector: 'app-reject-dialog',
  template: `
    <div class="reject-dialog">
      <h2 mat-dialog-title>
        <mat-icon>warning</mat-icon>
        Reject Fraud Report
      </h2>
      
      <mat-dialog-content>
        <p>Please provide a reason for rejecting this fraud report. This will help the user understand why their submission was not approved.</p>
        
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Rejection Reason</mat-label>
          <textarea
            matInput
            [(ngModel)]="rejectionReason"
            placeholder="e.g., Insufficient evidence, Invalid ID number, Duplicate report..."
            rows="4"
            maxlength="500"
            required>
          </textarea>
          <mat-hint align="end">{{ rejectionReason?.length || 0 }}/500 characters</mat-hint>
        </mat-form-field>
      </mat-dialog-content>
      
      <mat-dialog-actions>
        <button mat-button (click)="dialogRef.close()">Cancel</button>
        <button 
          mat-flat-button 
          color="warn" 
          (click)="confirmReject()"
          [disabled]="!rejectionReason?.trim()">
          <mat-icon>close</mat-icon>
          Reject Report
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .reject-dialog {
      min-width: 400px;
    }
    
    .full-width {
      width: 100%;
      margin-top: 16px;
    }
    
    mat-dialog-actions {
      justify-content: flex-end;
      gap: 8px;
    }
  `],
  standalone: false
})
export class RejectDialogComponent {
  rejectionReason = '';

  constructor(
    public dialogRef: MatDialogRef<RejectDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  confirmReject() {
    if (this.rejectionReason?.trim()) {
      this.dialogRef.close({ 
        action: 'reject', 
        flagId: this.data.flagId, 
        reason: this.rejectionReason.trim() 
      });
    }
  }
}


