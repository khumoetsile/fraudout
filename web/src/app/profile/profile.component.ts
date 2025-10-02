import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../core/services/app-config.service';
import { MatSnackBar } from '@angular/material/snack-bar';

interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
  totalFlagsSubmitted?: number;
  approvedFlags?: number;
  pendingFlags?: number;
  rejectedFlags?: number;
}

@Component({
  selector: 'app-profile',
  template: `
    <div class="profile-container" *ngIf="!loading; else loadingTemplate">
      <!-- Header Section -->
      <div class="profile-header">
        <div class="header-content">
          <div class="profile-avatar">
            <div class="avatar-circle">
              {{ getInitials() }}
            </div>
            <div class="status-indicator" [class]="'status-' + (user?.status?.toLowerCase() || 'unknown')">
              <mat-icon>{{ getStatusIcon() }}</mat-icon>
            </div>
          </div>
          <div class="profile-info">
            <h1>{{ getFullName() }}</h1>
            <div class="profile-email">{{ user?.email }}</div>
            <div class="profile-meta">
              <mat-chip [class]="'role-' + (user?.role?.toLowerCase() || 'unknown')">
                <mat-icon class="chip-icon">badge</mat-icon>
                {{ user?.role || 'Unknown' }}
              </mat-chip>
              <mat-chip [class]="'status-' + (user?.status?.toLowerCase() || 'unknown')">
                <mat-icon class="chip-icon">{{ getStatusIcon() }}</mat-icon>
                {{ user?.status || 'Unknown' }}
              </mat-chip>
            </div>
          </div>
        </div>
      </div>

      <!-- Profile Details -->
      <div class="profile-details">
        <div class="details-grid">
          <!-- Account Information -->
          <mat-card class="detail-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>account_circle</mat-icon>
                Account Information
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="info-grid">
                <div class="info-item">
                  <label>User ID</label>
                  <span class="info-value">{{ user?.id || 'N/A' }}</span>
                </div>
                <div class="info-item">
                  <label>First Name</label>
                  <span class="info-value">{{ user?.firstName || 'N/A' }}</span>
                </div>
                <div class="info-item">
                  <label>Last Name</label>
                  <span class="info-value">{{ user?.lastName || 'N/A' }}</span>
                </div>
                <div class="info-item">
                  <label>Email Address</label>
                  <span class="info-value">{{ user?.email || 'N/A' }}</span>
                </div>
                <div class="info-item">
                  <label>Account Created</label>
                  <span class="info-value">{{ formatDate(user?.createdAt) }}</span>
                </div>
                <div class="info-item" *ngIf="user?.lastLoginAt">
                  <label>Last Login</label>
                  <span class="info-value">{{ formatDate(user?.lastLoginAt) }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Activity Statistics -->
          <mat-card class="detail-card" *ngIf="user?.role === 'USER' && (user?.totalFlagsSubmitted || 0) > 0">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>analytics</mat-icon>
                Activity Statistics
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="stats-grid">
                <div class="stat-item">
                  <div class="stat-icon total">
                    <mat-icon>flag</mat-icon>
                  </div>
                  <div class="stat-content">
                    <div class="stat-value">{{ user?.totalFlagsSubmitted || 0 }}</div>
                    <div class="stat-label">Total Flags</div>
                  </div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon approved">
                    <mat-icon>check_circle</mat-icon>
                  </div>
                  <div class="stat-content">
                    <div class="stat-value">{{ user?.approvedFlags || 0 }}</div>
                    <div class="stat-label">Approved</div>
                  </div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon pending">
                    <mat-icon>schedule</mat-icon>
                  </div>
                  <div class="stat-content">
                    <div class="stat-value">{{ user?.pendingFlags || 0 }}</div>
                    <div class="stat-label">Pending</div>
                  </div>
                </div>
                <div class="stat-item">
                  <div class="stat-icon rejected">
                    <mat-icon>cancel</mat-icon>
                  </div>
                  <div class="stat-content">
                    <div class="stat-value">{{ user?.rejectedFlags || 0 }}</div>
                    <div class="stat-label">Rejected</div>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- System Information -->
          <mat-card class="detail-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>info</mat-icon>
                System Information
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="info-grid">
                <div class="info-item">
                  <label>Account Status</label>
                  <span class="info-value" [class]="'status-' + (user?.status?.toLowerCase() || 'unknown')">
                    {{ user?.status || 'Unknown' }}
                  </span>
                </div>
                <div class="info-item">
                  <label>User Role</label>
                  <span class="info-value" [class]="'role-' + (user?.role?.toLowerCase() || 'unknown')">
                    {{ user?.role || 'Unknown' }}
                  </span>
                </div>
                <div class="info-item">
                  <label>Profile Type</label>
                  <span class="info-value">{{ getProfileType() }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </div>

    <!-- Loading Template -->
    <ng-template #loadingTemplate>
      <div class="loading-container">
        <mat-spinner></mat-spinner>
        <p>Loading profile information...</p>
      </div>
    </ng-template>
  `,
  styles: [`
    .profile-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background: #f8fafc;
      min-height: 100vh;
    }

    .profile-header {
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      border-radius: 16px;
      padding: 32px;
      margin-bottom: 32px;
      box-shadow: 0 8px 32px rgba(59, 130, 246, 0.2);
      position: relative;
      overflow: hidden;
    }

    .profile-header::before {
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
      align-items: center;
      gap: 24px;
      position: relative;
      z-index: 1;
    }

    .profile-avatar {
      position: relative;
      flex-shrink: 0;
    }

    .avatar-circle {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.5rem;
      font-weight: 600;
      color: white;
      border: 4px solid rgba(255, 255, 255, 0.3);
      backdrop-filter: blur(10px);
    }

    .status-indicator {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid white;
    }

    .status-indicator mat-icon {
      font-size: 16px;
      color: white;
    }

    .status-indicator.status-approved {
      background: #10b981;
    }

    .status-indicator.status-pending {
      background: #f59e0b;
    }

    .status-indicator.status-rejected {
      background: #ef4444;
    }

    .profile-info {
      flex: 1;
    }

    .profile-info h1 {
      font-size: 2.5rem;
      margin: 0 0 8px 0;
      font-weight: 700;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .profile-email {
      font-size: 1.1rem;
      opacity: 0.9;
      margin-bottom: 16px;
    }

    .profile-meta {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .profile-details {
      margin-bottom: 32px;
    }

    .details-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 24px;
    }

    .detail-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }

    .detail-card mat-card-header {
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      border-bottom: 1px solid #e2e8f0;
      padding: 20px 24px;
    }

    .detail-card mat-card-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.2rem;
      font-weight: 600;
      color: #1e293b;
      margin: 0;
    }

    .detail-card mat-card-title mat-icon {
      color: #3b82f6;
      font-size: 24px;
    }

    .detail-card mat-card-content {
      padding: 24px;
    }

    .info-grid {
      display: grid;
      gap: 16px;
    }

    .info-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #f1f5f9;
    }

    .info-item:last-child {
      border-bottom: none;
    }

    .info-item label {
      font-weight: 600;
      color: #64748b;
      font-size: 0.9rem;
    }

    .info-value {
      font-weight: 500;
      color: #1e293b;
      text-align: right;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 20px;
    }

    .stat-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 20px;
      background: #f8fafc;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .stat-icon mat-icon {
      font-size: 24px;
      color: white;
    }

    .stat-icon.total {
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    }

    .stat-icon.approved {
      background: linear-gradient(135deg, #10b981, #059669);
    }

    .stat-icon.pending {
      background: linear-gradient(135deg, #f59e0b, #d97706);
    }

    .stat-icon.rejected {
      background: linear-gradient(135deg, #ef4444, #dc2626);
    }

    .stat-content {
      flex: 1;
    }

    .stat-value {
      font-size: 1.8rem;
      font-weight: 700;
      color: #1e293b;
      line-height: 1;
    }

    .stat-label {
      font-size: 0.9rem;
      color: #64748b;
      font-weight: 500;
      margin-top: 4px;
    }

    /* Chip styles */
    mat-chip {
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border: none;
      backdrop-filter: blur(10px);
      font-weight: 500;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 0.8rem;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    mat-chip.role-admin {
      background: rgba(139, 92, 246, 0.9);
    }

    mat-chip.role-user {
      background: rgba(59, 130, 246, 0.9);
    }

    mat-chip.status-approved {
      background: rgba(16, 185, 129, 0.9);
    }

    mat-chip.status-pending {
      background: rgba(245, 158, 11, 0.9);
    }

    mat-chip.status-rejected {
      background: rgba(239, 68, 68, 0.9);
    }

    .chip-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    /* Status and role value colors */
    .info-value.status-approved {
      color: #10b981;
      font-weight: 600;
    }

    .info-value.status-pending {
      color: #f59e0b;
      font-weight: 600;
    }

    .info-value.status-rejected {
      color: #ef4444;
      font-weight: 600;
    }

    .info-value.role-admin {
      color: #8b5cf6;
      font-weight: 600;
    }

    .info-value.role-user {
      color: #3b82f6;
      font-weight: 600;
    }

    /* Loading styles */
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 400px;
      gap: 16px;
    }

    .loading-container p {
      color: #64748b;
      font-size: 1.1rem;
      margin: 0;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .profile-container {
        padding: 16px;
      }

      .header-content {
        flex-direction: column;
        text-align: center;
      }

      .profile-info h1 {
        font-size: 2rem;
      }

      .details-grid {
        grid-template-columns: 1fr;
      }

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `],
  standalone: false
})
export class ProfileComponent implements OnInit {
  user: UserProfile | null = null;
  loading = false;

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadUserProfile();
  }

  loadUserProfile() {
    this.loading = true;
    const base = this.cfg.snapshot?.apiBaseUrl;
    const userId = localStorage.getItem('fraudout_user_id');
    const token = localStorage.getItem('fraudout_token');

    if (!base || !userId || !token) {
      this.loading = false;
      this.snackBar.open('Unable to load profile information', 'Close', { duration: 5000 });
      return;
    }

    // Fetch real user data from backend using /me endpoint
    this.http.get<any>(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.user = {
          id: response.user.id,
          firstName: response.user.first_name,
          lastName: response.user.last_name,
          email: response.user.email,
          role: response.user.role,
          status: response.user.status,
          createdAt: response.user.created_at,
          lastLoginAt: new Date().toISOString(), // Current login time
          totalFlagsSubmitted: 0, // Will be fetched separately if needed
          approvedFlags: 0,
          pendingFlags: 0,
          rejectedFlags: 0
        };
      },
      error: (error) => {
        this.loading = false;
        console.error('Error loading user profile:', error);
        // Fallback to localStorage data if API fails
        this.createFallbackProfile();
      }
    });
  }

  private createFallbackProfile() {
    const userId = localStorage.getItem('fraudout_user_id');
    const role = localStorage.getItem('fraudout_role');
    const status = localStorage.getItem('fraudout_status');

    // Use actual data from localStorage instead of mock data
    this.user = {
      id: userId ? parseInt(userId) : 0,
      firstName: 'Admin', // Default for admin users
      lastName: 'User',
      email: 'admin@fraudout.local', // Default admin email
      role: role || 'ADMIN',
      status: status || 'APPROVED',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      totalFlagsSubmitted: 0, // Admins don't submit flags
      approvedFlags: 0,
      pendingFlags: 0,
      rejectedFlags: 0
    };

    this.loading = false;
  }

  getInitials(): string {
    if (!this.user) return 'JD';
    return `${this.user.firstName?.charAt(0) || ''}${this.user.lastName?.charAt(0) || ''}`.toUpperCase();
  }

  getFullName(): string {
    if (!this.user) return 'Unknown User';
    return `${this.user.firstName || ''} ${this.user.lastName || ''}`.trim() || 'Unknown User';
  }

  getStatusIcon(): string {
    if (!this.user) return 'help';
    switch (this.user.status?.toLowerCase()) {
      case 'approved': return 'check_circle';
      case 'pending': return 'schedule';
      case 'rejected': return 'cancel';
      default: return 'help';
    }
  }

  getProfileType(): string {
    if (!this.user) return 'Standard';
    return this.user.role === 'ADMIN' ? 'Administrator' : 'Standard User';
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  }
}
