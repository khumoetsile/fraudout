import { Component, OnInit, Inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppConfigService } from '../core/services/app-config.service';
import { RejectDialogComponent } from './flag-approvals.component';

@Component({
  selector: 'app-flag-details',
  template: `
    <div class="flag-details-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-content">
          <button mat-icon-button (click)="goBack()" class="back-btn">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Fraud Report Details</h1>
            <p>Comprehensive information about this fraud report</p>
          </div>
        </div>
        
        <!-- Action Buttons -->
        <div class="header-actions" *ngIf="flagDetails && flagDetails.status === 'PENDING'">
          <button mat-flat-button color="warn" (click)="rejectFlag()">
            <mat-icon>close</mat-icon>
            Reject Report
          </button>
          <button mat-flat-button color="primary" (click)="approveFlag()">
            <mat-icon>check</mat-icon>
            Approve Report
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="loading">
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        <p>Loading flag details...</p>
      </div>

      <!-- Error State -->
      <div class="error-container" *ngIf="error">
        <mat-icon class="error-icon">error</mat-icon>
        <h3>Error Loading Details</h3>
        <p>{{ error }}</p>
        <button mat-raised-button color="primary" (click)="loadFlagDetails()">
          Try Again
        </button>
      </div>

      <!-- Flag Details Content -->
      <div class="details-content" *ngIf="flagDetails && !loading && !error">
        <div class="details-grid">
          <!-- Basic Information Card -->
          <mat-card class="info-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>info</mat-icon>
                Basic Information
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="info-grid">
                <div class="info-item">
                  <label>Report ID</label>
                  <span class="value">{{ flagDetails.id }}</span>
                </div>
                <div class="info-item">
                  <label>Status</label>
                  <span class="status-badge" [class]="'status-' + flagDetails.status.toLowerCase()">
                    {{ flagDetails.status }}
                  </span>
                </div>
                <div class="info-item">
                  <label>Submitted Date</label>
                  <span class="value">{{ formatDate(flagDetails.createdAt) }}</span>
                </div>
                <div class="info-item">
                  <label>Last Updated</label>
                  <span class="value">{{ formatDate(flagDetails.updatedAt) }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Fraudster Information Card -->
          <mat-card class="info-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>person</mat-icon>
                Fraudster Information
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="info-grid">
                <div class="info-item">
                  <label>ID Number</label>
                  <span class="value">{{ flagDetails.idNumber }}</span>
                </div>
                <div class="info-item">
                  <label>Full Name</label>
                  <span class="value">{{ flagDetails.fullName }}</span>
                </div>
                <div class="info-item" *ngIf="flagDetails.fraudsterDetails?.phone">
                  <label>Phone Number</label>
                  <span class="value">{{ flagDetails.fraudsterDetails.phone }}</span>
                </div>
                <div class="info-item" *ngIf="flagDetails.fraudsterDetails?.email">
                  <label>Email Address</label>
                  <span class="value">{{ flagDetails.fraudsterDetails.email }}</span>
                </div>
                <div class="info-item" *ngIf="flagDetails.fraudsterDetails?.address">
                  <label>Address</label>
                  <span class="value">{{ flagDetails.fraudsterDetails.address }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Report Details Card -->
          <mat-card class="info-card full-width">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>description</mat-icon>
                Report Details
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="reason-section">
                <label>Reason for Flagging</label>
                <div class="reason-content">{{ flagDetails.reason || 'No reason provided' }}</div>
              </div>
              
              <div class="rejection-section" *ngIf="flagDetails.rejectionReason">
                <label>Rejection Reason</label>
                <div class="rejection-content">{{ flagDetails.rejectionReason }}</div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Submitted By Card -->
          <mat-card class="info-card" *ngIf="flagDetails.submittedBy">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>person_add</mat-icon>
                Submitted By
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="info-grid">
                <div class="info-item">
                  <label>Name</label>
                  <span class="value">{{ flagDetails.submittedBy.name }}</span>
                </div>
                <div class="info-item">
                  <label>Email</label>
                  <span class="value">{{ flagDetails.submittedBy.email }}</span>
                </div>
                <div class="info-item" *ngIf="flagDetails.submittedBy.company">
                  <label>Company</label>
                  <span class="value">{{ flagDetails.submittedBy.company }}</span>
                </div>
                <div class="info-item" *ngIf="flagDetails.submittedBy.location">
                  <label>Location</label>
                  <span class="value">{{ flagDetails.submittedBy.location }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Documents Card -->
          <mat-card class="info-card full-width" *ngIf="flagDetails.documents && flagDetails.documents.length > 0">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>attach_file</mat-icon>
                Submitted Documents ({{ flagDetails.documents.length }})
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="documents-grid">
                <div class="document-item" *ngFor="let doc of flagDetails.documents">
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
                    <div class="document-overlay">
                      <mat-icon>zoom_in</mat-icon>
                    </div>
                  </div>
                  <div class="document-actions">
                    <button mat-icon-button (click)="viewDocument(doc)" matTooltip="View">
                      <mat-icon>visibility</mat-icon>
                    </button>
                    <button mat-icon-button (click)="downloadDocument(doc)" matTooltip="Download">
                      <mat-icon>download</mat-icon>
                    </button>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Audit Trail Card -->
          <mat-card class="info-card full-width" *ngIf="flagDetails.auditTrail && flagDetails.auditTrail.length > 0">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>history</mat-icon>
                Audit Trail
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="audit-timeline">
                <div class="audit-item" *ngFor="let audit of flagDetails.auditTrail">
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
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .flag-details-page {
      padding: 24px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 32px;
      padding: 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      color: white;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .back-btn {
      color: white;
    }

    .header-info h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 600;
    }

    .header-info p {
      margin: 4px 0 0 0;
      opacity: 0.9;
    }

    .header-actions {
      display: flex;
      gap: 12px;
    }

    .loading-container, .error-container {
      text-align: center;
      padding: 48px 24px;
    }

    .error-icon {
      font-size: 4rem;
      color: #f44336;
      margin-bottom: 16px;
    }

    .details-content {
      margin-top: 24px;
    }

    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }

    .info-card.full-width {
      grid-column: 1 / -1;
    }

    .info-card {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .info-card mat-card-header {
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      margin: -16px -16px 16px -16px;
      padding: 16px;
      border-radius: 12px 12px 0 0;
    }

    .info-card mat-card-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 600;
      color: #495057;
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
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

    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-badge.status-pending {
      background: #fff3cd;
      color: #856404;
    }

    .status-badge.status-approved {
      background: #d4edda;
      color: #155724;
    }

    .status-badge.status-rejected {
      background: #f8d7da;
      color: #721c24;
    }

    .reason-section, .rejection-section {
      margin-bottom: 16px;
    }

    .reason-section label, .rejection-section label {
      font-size: 12px;
      font-weight: 600;
      color: #6c757d;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
      display: block;
    }

    .reason-content, .rejection-content {
      background: #f8f9fa;
      padding: 16px;
      border-radius: 8px;
      border-left: 4px solid #007bff;
      font-size: 14px;
      line-height: 1.6;
      color: #495057;
    }

    .rejection-content {
      border-left-color: #dc3545;
      background: #f8d7da;
      color: #721c24;
    }

    .documents-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }

    .document-item {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 16px;
      border: 1px solid #dee2e6;
    }

    .document-preview {
      display: flex;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      position: relative;
      margin-bottom: 12px;
    }

    .document-preview:hover .document-overlay {
      opacity: 1;
    }

    .document-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      background: #007bff;
      color: white;
      border-radius: 8px;
    }

    .document-info {
      flex: 1;
    }

    .document-name {
      font-size: 14px;
      font-weight: 500;
      color: #212529;
      margin-bottom: 4px;
    }

    .document-meta {
      font-size: 12px;
      color: #6c757d;
    }

    .document-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .document-overlay mat-icon {
      color: white;
      font-size: 24px;
    }

    .document-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }

    .audit-timeline {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .audit-item {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 4px solid #007bff;
    }

    .audit-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: #007bff;
      color: white;
      border-radius: 50%;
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
      margin-bottom: 4px;
    }

    .audit-meta {
      font-size: 12px;
      color: #6c757d;
      margin-bottom: 4px;
    }

    .audit-reason {
      font-size: 12px;
      color: #495057;
      font-style: italic;
      background: white;
      padding: 8px;
      border-radius: 4px;
      margin-top: 8px;
    }

    @media (max-width: 768px) {
      .details-grid {
        grid-template-columns: 1fr;
      }

      .info-grid {
        grid-template-columns: 1fr;
      }

      .page-header {
        flex-direction: column;
        gap: 16px;
        align-items: stretch;
      }

      .header-actions {
        justify-content: center;
      }
    }
  `],
  standalone: false
})
export class FlagDetailsComponent implements OnInit {
  flagDetails: any = null;
  loading = false;
  error = '';
  flagId: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.flagId = this.route.snapshot.paramMap.get('id');
    if (this.flagId) {
      this.loadFlagDetails();
    } else {
      this.error = 'Invalid flag ID';
    }
  }

  loadFlagDetails(): void {
    if (!this.flagId) return;
    
    this.loading = true;
    this.error = '';
    const api = this.cfg.snapshot?.apiBaseUrl;
    
    if (!api) {
      this.error = 'Configuration not loaded';
      this.loading = false;
      return;
    }

    this.http.get<any>(`${api}/admin/flags/${this.flagId}/details`).subscribe({
      next: (flagDetails) => {
        this.loading = false;
        this.flagDetails = flagDetails;
      },
      error: (error) => {
        this.loading = false;
        this.error = error.error?.message || 'Failed to load flag details';
        console.error('Error fetching flag details:', error);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/flags']);
  }

  approveFlag(): void {
    if (!this.flagId) return;
    
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.patch(`${base}/admin/flags/${this.flagId}/approve`, {}).subscribe({
      next: () => {
        this.snackBar.open('Fraud report approved successfully', 'Close', { duration: 3000 });
        this.loadFlagDetails(); // Refresh the details
      },
      error: (error) => {
        const message = error.error?.message || 'Failed to approve fraud report';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  rejectFlag(): void {
    // Open reject dialog
    const dialogRef = this.dialog.open(RejectDialogComponent, {
      data: { flagId: this.flagId },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.performRejection(result.reason);
      }
    });
  }

  private performRejection(reason: string): void {
    if (!this.flagId) return;
    
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.patch(`${base}/admin/flags/${this.flagId}/reject`, {
      reason: reason
    }).subscribe({
      next: () => {
        this.snackBar.open('Fraud report rejected successfully', 'Close', { duration: 3000 });
        this.loadFlagDetails(); // Refresh the details
      },
      error: (error) => {
        const message = error.error?.message || 'Failed to reject fraud report';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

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

  viewDocument(doc: any): void {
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

  downloadDocument(doc: any): void {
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
}

