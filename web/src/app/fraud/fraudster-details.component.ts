import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppConfigService } from '../core/services/app-config.service';

interface FraudsterFlag {
  id: number;
  reason: string;
  status: string;
  priority?: string;
  created_at: string;
  user_name?: string;
  user_first_name?: string;
  user_last_name?: string;
  documents?: any[];
}

interface FraudsterDetails {
  id: number;
  idNumber: string;
  fullName: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  totalFlags: number;
  flags: FraudsterFlag[];
  firstFlagged?: string | null;
  lastFlagged?: string | null;
  documents?: any[];
}

@Component({
  selector: 'app-fraudster-details',
  template: `
  <div class="fraudster-details">
    <!-- Header Section -->
    <div class="details-header">
      <div class="header-content">
        <div class="fraudster-avatar">
          <mat-icon class="avatar-icon">person</mat-icon>
        </div>
        <div class="fraudster-info">
          <h1>{{ fraudster?.fullName || 'Unknown' }}</h1>
          <div class="id-number">{{ fraudster?.idNumber }}</div>
          <div class="status-chips">
            <mat-chip [class]="'risk-' + (fraudster?.riskLevel?.toLowerCase() || 'unknown')">
              <mat-icon class="chip-icon">warning</mat-icon>
              {{ fraudster?.riskLevel || 'Unknown' }} Risk
            </mat-chip>
            <mat-chip class="flags-count">
              <mat-icon class="chip-icon">flag</mat-icon>
              {{ fraudster?.totalFlags || 0 }} Reports
            </mat-chip>
            <mat-chip class="approved-flags" *ngIf="fraudster?.flags">
              <mat-icon class="chip-icon">check_circle</mat-icon>
              {{ getApprovedFlagsCount() }} Approved
            </mat-chip>
          </div>
          <div class="fraudster-meta" *ngIf="fraudster?.firstFlagged || fraudster?.lastFlagged">
            <div class="meta-item" *ngIf="fraudster?.firstFlagged">
              <mat-icon>schedule</mat-icon>
              <span>First reported: {{ formatDate(fraudster?.firstFlagged) }}</span>
            </div>
            <div class="meta-item" *ngIf="fraudster?.lastFlagged">
              <mat-icon>update</mat-icon>
              <span>Last reported: {{ formatDate(fraudster?.lastFlagged) }}</span>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" routerLink="/fraud/flag">
            <mat-icon>add</mat-icon>
            Report Fraud
          </button>
          <button mat-icon-button (click)="goBack()" matTooltip="Go Back">
            <mat-icon>arrow_back</mat-icon>
          </button>
        </div>
      </div>
    </div>

    <!-- Timeline Section -->
    <mat-card class="timeline-card">
      <mat-card-header>
        <mat-card-title>Fraud Report Timeline</mat-card-title>
         <mat-card-subtitle>
           {{ getApprovedFlagsCount() }} approved reports
         </mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
         <div class="timeline" *ngIf="fraudster && fraudster.flags && getApprovedFlagsCount() > 0; else noReports">
          <div
            class="timeline-item"
             *ngFor="let flag of paginatedFlags"
             [class]="'priority-' + (flag.priority?.toLowerCase() || 'medium')">

            <div class="timeline-marker">
              <mat-icon class="marker-icon">{{ getFlagIcon(flag.status) }}</mat-icon>
            </div>

            <div class="timeline-content">
              <div class="timeline-header">
                <div class="flag-reason">{{ flag.reason || 'Fraud Report' }}</div>
                <div class="flag-meta">
                  <mat-chip [class]="'status-' + (flag.status?.toLowerCase() || 'unknown')">
                    <mat-icon class="chip-icon">{{ getFlagIcon(flag.status) }}</mat-icon>
                    {{ flag.status || 'Unknown' }}
                  </mat-chip>
                  <span class="flag-date">{{ formatDate(flag.created_at) }}</span>
                  <span class="flag-reporter" *ngIf="flag.user_first_name || flag.user_last_name">
                    <mat-icon>person</mat-icon>
                    {{ flag.user_first_name }} {{ flag.user_last_name }}
                  </span>
                </div>
              </div>
              

              <div class="flag-details" *ngIf="flag.documents && flag.documents.length > 0">
                <h4>Supporting Documents ({{ flag.documents.length }})</h4>
                <div class="documents-gallery">
                  <div
                    class="document-thumbnail"
                    *ngFor="let doc of flag.documents"
                    (click)="openDocument(doc)">
                    <mat-icon class="doc-icon">{{ getDocumentIcon(doc.type) }}</mat-icon>
                    <div class="doc-name">{{ doc.name }}</div>
                    <div class="doc-size">{{ formatFileSize(doc.size) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

         <!-- Pagination -->
         <mat-paginator
           *ngIf="shouldShowPagination"
           [length]="approvedFlagsCount"
           [pageSize]="pageSize"
           [pageSizeOptions]="[3, 5, 10]"
           [pageIndex]="currentPage"
           (page)="onPageChange($event)"
           showFirstLastButtons>
         </mat-paginator>

        <ng-template #noReports>
          <div class="no-reports">
            <mat-icon class="no-reports-icon">flag</mat-icon>
             <h3>No Approved Reports Found</h3>
             <p>This individual has no approved fraud reports in our system.</p>
            <button mat-raised-button color="primary" routerLink="/fraud/flag">
              <mat-icon>add</mat-icon>
              Report First Incident
            </button>
          </div>
        </ng-template>
      </mat-card-content>
    </mat-card>

    <!-- Document Lightbox -->
    <div class="lightbox-overlay" *ngIf="selectedDocument" (click)="closeDocument()">
      <div class="lightbox-content" (click)="$event.stopPropagation()">
        <div class="lightbox-header">
          <h3>{{ selectedDocument.name }}</h3>
          <button mat-icon-button (click)="closeDocument()">
            <mat-icon>close</mat-icon>
          </button>
        </div>
        <div class="lightbox-body">
          <div class="document-preview" *ngIf="selectedDocument.type?.includes('image')">
            <img [src]="selectedDocument.url" alt="{{ selectedDocument.name }}" />
          </div>
          <div class="document-preview" *ngIf="selectedDocument.type === 'application/pdf'">
            <iframe [src]="selectedDocument.url" width="100%" height="600px"></iframe>
          </div>
        </div>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .fraudster-details {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
      background: #f8fafc;
      min-height: 100vh;
    }

    .details-header {
      margin-bottom: 24px;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
      position: relative;
      overflow: hidden;
    }

    .details-header::before {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 200px;
      height: 200px;
      background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
      border-radius: 50%;
      transform: translate(50%, -50%);
    }

    .header-content {
      display: flex;
      align-items: flex-start;
      gap: 20px;
      position: relative;
      z-index: 1;
      padding: 8px 0;
    }

    .fraudster-avatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid rgba(255, 255, 255, 0.3);
      backdrop-filter: blur(10px);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      flex-shrink: 0;
    }

    .avatar-icon {
      font-size: 2rem;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
    }

    .fraudster-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 80px;
    }

    .fraudster-info h1 {
      font-size: 1.8rem;
      margin: 0 0 6px 0;
      font-weight: 600;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
      line-height: 1.2;
      word-break: break-word;
    }

    .id-number {
      font-size: 0.9rem;
      opacity: 0.9;
      margin-bottom: 10px;
      font-family: 'Courier New', monospace;
      background: rgba(255, 255, 255, 0.1);
      padding: 4px 8px;
      border-radius: 4px;
      display: inline-block;
      word-break: break-all;
    }

    .status-chips {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      align-items: center;
    }

    .fraudster-meta {
      display: flex;
      gap: 20px;
      margin-top: 8px;
      flex-wrap: wrap;
      align-items: center;
    }

    .meta-item {
      display: flex;
      align-items: center;
      gap: 6px;
      color: rgba(255, 255, 255, 0.9);
      font-size: 0.875rem;
    }

    .meta-item mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-actions {
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: flex-end;
      justify-content: space-between;
      min-height: 80px;
    }

    .timeline-card {
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
      border: 1px solid rgba(0, 0, 0, 0.05);
    }

    .timeline {
      position: relative;
      padding: 16px 0;
    }

    .timeline::before {
      content: '';
      position: absolute;
      left: 20px;
      top: 0;
      bottom: 0;
      width: 2px;
      background: linear-gradient(to bottom, #93c5fd, #3b82f6);
    }

    .timeline-item {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 20px;
      padding: 16px;
      border-radius: 8px;
      position: relative;
      background: #f8fafc;
      border: 1px solid rgba(0, 0, 0, 0.05);
      transition: all 0.3s ease;
    }

    .timeline-item:hover {
      background: #f1f5f9;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      transform: translateY(-2px);
    }

    .timeline-item.priority-high {
      background: rgba(244, 67, 54, 0.1);
      border-left: 4px solid var(--warn);
    }

    .timeline-item.priority-medium {
      background: rgba(255, 152, 0, 0.1);
      border-left: 4px solid #ff9800;
    }

    .timeline-item.priority-low {
      background: rgba(76, 175, 80, 0.1);
      border-left: 4px solid var(--success);
    }

    .timeline-marker {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: white;
      border: 2px solid #3b82f6;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);
      transition: all 0.3s ease;
      flex-shrink: 0;
      position: relative;
      left: -1px; /* Center the marker on the timeline */
    }

    .timeline-marker:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 20px rgba(59, 130, 246, 0.3);
    }

    .marker-icon {
      color: #3b82f6;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
    }

    .timeline-content {
      flex: 1;
      padding-left: 4px;
    }

    .timeline-header {
      margin-bottom: 12px;
    }

    .flag-reason {
      font-size: 1rem;
      font-weight: 600;
      color: #1e40af;
      margin-bottom: 8px;
      line-height: 1.4;
      word-break: break-word;
    }

    .flag-meta {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .flag-date {
      color: rgba(0, 0, 0, 0.6);
      font-size: 0.875rem;
    }

    .flag-reporter {
      display: flex;
      align-items: center;
      gap: 4px;
      color: rgba(0, 0, 0, 0.6);
      font-size: 0.875rem;
    }

    .flag-reporter mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .chip-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-right: 0;
      vertical-align: middle;
      line-height: 1;
    }

     /* Enhanced mat-chip styles */
     mat-chip,
     .mat-mdc-chip,
     .mdc-evolution-chip,
     .mat-mdc-standard-chip,
     .mdc-evolution-chip__surface,
     .mdc-evolution-chip__surface--primary {
       background: rgba(255, 255, 255, 0.2);
       color: white;
       border: none !important;
       border-width: 0 !important;
       border-style: none !important;
       outline: none !important;
       box-shadow: none !important;
       backdrop-filter: blur(10px);
       font-weight: 500;
       padding: 6px 12px;
       font-size: 0.75rem;
       min-height: 28px;
       display: flex;
       align-items: center;
       justify-content: flex-start;
       gap: 6px;
       line-height: 1;
     }

     /* Target all possible Material Design chip elements */
     .mat-mdc-chip *,
     .mdc-evolution-chip *,
     .mat-mdc-standard-chip * {
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
     }

     /* Global override for any remaining Material Design chip borders */
     ::ng-deep .mat-mdc-chip,
     ::ng-deep .mdc-evolution-chip,
     ::ng-deep .mat-mdc-standard-chip {
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
     }

     ::ng-deep .mat-mdc-chip *,
     ::ng-deep .mdc-evolution-chip *,
     ::ng-deep .mat-mdc-standard-chip * {
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
     }

     mat-chip.risk-high {
       background: rgba(239, 68, 68, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.risk-medium {
       background: rgba(245, 158, 11, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.risk-low {
       background: rgba(34, 197, 94, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.flags-count {
       background: rgba(59, 130, 246, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.approved-flags {
       background: rgba(34, 197, 94, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

    /* Ensure mat-icon elements in chips are properly centered */
    mat-chip mat-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      line-height: 1;
    }

     mat-chip.status-approved {
       background: rgba(34, 197, 94, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.status-pending {
       background: rgba(245, 158, 11, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

     mat-chip.status-rejected {
       background: rgba(239, 68, 68, 0.9);
       border: none !important;
       outline: none !important;
       box-shadow: none !important;
       color: white;
     }

    .doc-size {
      font-size: var(--text-xs);
      color: rgba(0, 0, 0, 0.6);
      margin-top: var(--space-xs);
    }

    .flag-details h4 {
      margin: 16px 0 12px 0;
      color: #1e40af;
      font-size: 0.9rem;
      font-weight: 600;
    }

    .documents-gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      gap: 12px;
    }

    .document-thumbnail {
      padding: 12px;
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: 8px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s ease;
      background: white;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }

    .document-thumbnail:hover {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.05);
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
    }

    .doc-icon {
      font-size: 1.5rem;
      color: #3b82f6;
      margin-bottom: 8px;
    }

    .doc-name {
      font-size: 0.75rem;
      color: rgba(0, 0, 0, 0.7);
      word-break: break-all;
      line-height: 1.2;
    }

    .no-reports {
      text-align: center;
      padding: var(--space-2xl);
    }

    .no-reports-icon {
      font-size: 4rem;
      color: rgba(0, 0, 0, 0.3);
      margin-bottom: var(--space-lg);
    }

    .lightbox-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .lightbox-content {
      max-width: 90vw;
      max-height: 90vh;
      background: white;
      border-radius: var(--border-radius);
      overflow: hidden;
    }

    .lightbox-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-lg);
      border-bottom: 1px solid rgba(0, 0, 0, 0.1);
    }

    .lightbox-body {
      padding: var(--space-lg);
    }

    .document-preview img {
      max-width: 100%;
      max-height: 70vh;
      object-fit: contain;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .fraudster-details {
        padding: var(--space-md);
      }

      .header-content {
        flex-direction: column;
        text-align: center;
      }

      .fraudster-info {
        text-align: center;
      }

      .header-actions {
        align-items: center;
      }

      .timeline::before {
        left: 20px;
      }

      .timeline-marker {
        width: 40px;
        height: 40px;
      }

      .marker-icon {
        font-size: 18px;
      }

      .documents-gallery {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `],
  standalone: false
})
export class FraudsterDetailsComponent implements OnInit {
  fraudster: FraudsterDetails | null = null;
  selectedDocument: any = null;
  loading = false;
  
  // Pagination properties
  pageSize = 3;
  currentPage = 0;
  paginatedFlags: FraudsterFlag[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.route.params.subscribe(params => {
      const id = params['idNumber'];
      if (id) {
        this.loadFraudsterDetails(id);
      }
    });
  }

  loadFraudsterDetails(idNumber: string) {
    this.loading = true;
    const base = this.cfg.snapshot!.apiBaseUrl;

    this.http.get<any>(`${base}/fraudsters/${idNumber}`).subscribe({
      next: (response) => {
        this.loading = false;
        console.log('Fraudster details response:', response);
        
        // Process the response data
        const fraudsterData = response.fraudster || response;
        const flagsData = response.flags || [];
        
         // Calculate risk level based on flags
         const approvedFlags = flagsData.filter((f: any) => f.status === 'APPROVED');
         const riskLevel = this.calculateRiskLevel(approvedFlags.length);
         
         // Calculate first and last flagged dates (only for approved reports)
         const sortedApprovedFlags = approvedFlags.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
         const firstFlagged = sortedApprovedFlags.length > 0 ? sortedApprovedFlags[0].created_at : null;
         const lastFlagged = sortedApprovedFlags.length > 0 ? sortedApprovedFlags[sortedApprovedFlags.length - 1].created_at : null;
        
         this.fraudster = {
           ...fraudsterData,
           riskLevel,
           totalFlags: flagsData.length,
           flags: flagsData,
           firstFlagged,
           lastFlagged
         };
         
         // Initialize pagination
         this.updatePaginatedFlags();
         
         console.log('Processed fraudster data:', this.fraudster);
         console.log('Flags data:', flagsData);
         console.log('Individual flag details:', flagsData.map((f: any) => ({
           reason: f.reason,
           status: f.status,
           priority: f.priority,
           created_at: f.created_at,
           user_first_name: f.user_first_name,
           user_last_name: f.user_last_name
         })));
      },
      error: (error) => {
        this.loading = false;
        console.error('Error loading fraudster details:', error);
        const message = error.error?.message || 'Failed to load fraudster details';
        this.snackBar.open(message, 'Close', { duration: 5000 });
        // Navigate back if fraudster not found
        this.goBack();
      }
    });
  }

  private calculateRiskLevel(flagCount: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (flagCount === 0) return 'LOW';
    if (flagCount <= 2) return 'MEDIUM';
    if (flagCount <= 5) return 'HIGH';
    return 'CRITICAL';
  }

  getApprovedFlagsCount(): number {
    if (!this.fraudster?.flags) return 0;
    return this.fraudster.flags.filter((f: any) => f.status === 'APPROVED').length;
  }

  getPendingFlagsCount(): number {
    if (!this.fraudster?.flags) return 0;
    return this.fraudster.flags.filter((f: any) => f.status === 'PENDING').length;
  }

  getFlagIcon(status: string): string {
    switch (status) {
      case 'APPROVED': return 'check_circle';
      case 'PENDING': return 'schedule';
      case 'REJECTED': return 'cancel';
      default: return 'help';
    }
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDate(dateString: string | null | undefined): string {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return String(dateString);
    }
  }


  goBack() {
    this.router.navigate(['/fraud/search']);
  }

  getDocumentIcon(type: string): string {
    if (type?.includes('pdf')) return 'picture_as_pdf';
    if (type?.includes('image')) return 'image';
    return 'insert_drive_file';
  }

  openDocument(doc: any) {
    this.selectedDocument = {
      ...doc,
      url: `/uploads/${doc.path}` // Assuming documents are served from uploads
    };
  }

  closeDocument() {
    this.selectedDocument = null;
  }

  updatePaginatedFlags() {
    if (!this.fraudster?.flags) {
      this.paginatedFlags = [];
      return;
    }
    
    // Filter to only show approved reports
    const approvedFlags = this.fraudster.flags.filter(flag => flag.status === 'APPROVED');
    
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedFlags = approvedFlags.slice(startIndex, endIndex);
  }

  onPageChange(event: any) {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.updatePaginatedFlags();
  }

  get shouldShowPagination(): boolean {
    const approvedCount = this.getApprovedFlagsCount();
    return approvedCount > 3;
  }

  get approvedFlagsCount(): number {
    return this.getApprovedFlagsCount();
  }
}


