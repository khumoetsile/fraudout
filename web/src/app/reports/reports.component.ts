import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../core/services/app-config.service';
import { MatSnackBar } from '@angular/material/snack-bar';

interface ReportData {
  totalFraudsters: number;
  totalFlags: number;
  approvedFlags: number;
  pendingFlags: number;
  rejectedFlags: number;
  totalUsers: number;
  approvedUsers: number;
  pendingUsers: number;
  rejectedUsers: number;
  flagsByMonth: Array<{ month: string; count: number }>;
  fraudstersByRisk: Array<{ risk: string; count: number }>;
  flagsByStatus: Array<{ status: string; count: number }>;
  recentActivity: Array<{ type: string; description: string; date: string; count: number }>;
}

@Component({
  selector: 'app-reports',
  template: `
    <div class="reports-container">
      <!-- Header -->
      <div class="reports-header">
        <h1>Analytics & Reports</h1>
        <p>Comprehensive insights into fraud detection and user activity</p>
        <button mat-raised-button color="primary" (click)="refreshData()" [disabled]="loading">
          <mat-icon>refresh</mat-icon>
          Refresh Data
        </button>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="loading">
        <mat-spinner></mat-spinner>
        <p>Loading reports data...</p>
      </div>

      <!-- Reports Content -->
      <div class="reports-content" *ngIf="!loading && reportData">
        <!-- Key Metrics -->
        <div class="metrics-grid">
          <mat-card class="metric-card fraudsters">
            <mat-card-content>
              <div class="metric-icon">
                <mat-icon>person_search</mat-icon>
              </div>
              <div class="metric-info">
                <div class="metric-value">{{ reportData.totalFraudsters }}</div>
                <div class="metric-label">Total Fraudsters</div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card flags">
            <mat-card-content>
              <div class="metric-icon">
                <mat-icon>flag</mat-icon>
              </div>
              <div class="metric-info">
                <div class="metric-value">{{ reportData.totalFlags }}</div>
                <div class="metric-label">Total Flags</div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card approved">
            <mat-card-content>
              <div class="metric-icon">
                <mat-icon>check_circle</mat-icon>
              </div>
              <div class="metric-info">
                <div class="metric-value">{{ reportData.approvedFlags }}</div>
                <div class="metric-label">Approved Flags</div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card users">
            <mat-card-content>
              <div class="metric-icon">
                <mat-icon>group</mat-icon>
              </div>
              <div class="metric-info">
                <div class="metric-value">{{ reportData.totalUsers }}</div>
                <div class="metric-label">Total Users</div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Charts Section -->
        <div class="charts-grid">
          <!-- Flags by Status -->
          <mat-card class="chart-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>pie_chart</mat-icon>
                Flags by Status
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="chart-container">
                <div class="status-chart">
                  <div class="status-item" *ngFor="let item of reportData.flagsByStatus" [class]="'status-item ' + item.status.toLowerCase()">
                    <div class="status-bar" [style.width.%]="getPercentage(item.count, reportData.totalFlags)">
                      <span class="status-label">{{ item.status }}</span>
                      <span class="status-count">{{ item.count }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Fraudsters by Risk Level -->
          <mat-card class="chart-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>warning</mat-icon>
                Fraudsters by Risk Level
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="chart-container">
                <div class="risk-chart">
                  <div class="risk-item" *ngFor="let item of reportData.fraudstersByRisk" 
                       [class]="'risk-' + item.risk.toLowerCase()">
                    <div class="risk-info">
                      <span class="risk-label">{{ item.risk }} Risk</span>
                      <span class="risk-count">{{ item.count }}</span>
                    </div>
                    <div class="risk-bar" [style.width.%]="getPercentage(item.count, reportData.totalFraudsters)"></div>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Detailed Statistics -->
        <div class="stats-grid">
          <!-- Flag Statistics -->
          <mat-card class="stats-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>analytics</mat-icon>
                Flag Statistics
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="stats-list">
                <div class="stat-row">
                  <span class="stat-label">Total Flags</span>
                  <span class="stat-value">{{ reportData.totalFlags }}</span>
                </div>
                <div class="stat-row approved">
                  <span class="stat-label">Approved</span>
                  <span class="stat-value">{{ reportData.approvedFlags }}</span>
                </div>
                <div class="stat-row pending">
                  <span class="stat-label">Pending</span>
                  <span class="stat-value">{{ reportData.pendingFlags }}</span>
                </div>
                <div class="stat-row rejected">
                  <span class="stat-label">Rejected</span>
                  <span class="stat-value">{{ reportData.rejectedFlags }}</span>
                </div>
                <div class="stat-row">
                  <span class="stat-label">Approval Rate</span>
                  <span class="stat-value">{{ getApprovalRate() }}%</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- User Statistics -->
          <mat-card class="stats-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>people</mat-icon>
                User Statistics
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="stats-list">
                <div class="stat-row">
                  <span class="stat-label">Total Users</span>
                  <span class="stat-value">{{ reportData.totalUsers }}</span>
                </div>
                <div class="stat-row approved">
                  <span class="stat-label">Approved</span>
                  <span class="stat-value">{{ reportData.approvedUsers }}</span>
                </div>
                <div class="stat-row pending">
                  <span class="stat-label">Pending</span>
                  <span class="stat-value">{{ reportData.pendingUsers }}</span>
                </div>
                <div class="stat-row rejected">
                  <span class="stat-label">Rejected</span>
                  <span class="stat-value">{{ reportData.rejectedUsers }}</span>
                </div>
                <div class="stat-row">
                  <span class="stat-label">Active Users</span>
                  <span class="stat-value">{{ reportData.approvedUsers }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Recent Activity -->
          <mat-card class="stats-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>history</mat-icon>
                Recent Activity
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="activity-list">
                <div class="activity-item" *ngFor="let activity of reportData.recentActivity">
                  <div class="activity-icon">
                    <mat-icon>{{ getActivityIcon(activity.type) }}</mat-icon>
                  </div>
                  <div class="activity-content">
                    <div class="activity-description">{{ activity.description }}</div>
                    <div class="activity-meta">
                      <span class="activity-count">{{ activity.count }} items</span>
                      <span class="activity-date">{{ formatDate(activity.date) }}</span>
                    </div>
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
    .reports-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 20px;
      background: #f8fafc;
      min-height: 100vh;
    }

    .reports-header {
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      border-radius: 16px;
      padding: 32px;
      margin-bottom: 32px;
      box-shadow: 0 8px 32px rgba(59, 130, 246, 0.2);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .reports-header h1 {
      font-size: 2.5rem;
      margin: 0 0 8px 0;
      font-weight: 700;
    }

    .reports-header p {
      font-size: 1.1rem;
      opacity: 0.9;
      margin: 0;
    }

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

    .reports-content {
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 24px;
    }

    .metric-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(0, 0, 0, 0.05);
      overflow: hidden;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .metric-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
    }

    .metric-card mat-card-content {
      padding: 24px;
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .metric-icon {
      width: 60px;
      height: 60px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .metric-icon mat-icon {
      font-size: 28px;
      color: white;
    }

    .metric-card.fraudsters .metric-icon {
      background: linear-gradient(135deg, #8b5cf6, #7c3aed);
    }

    .metric-card.flags .metric-icon {
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    }

    .metric-card.approved .metric-icon {
      background: linear-gradient(135deg, #10b981, #059669);
    }

    .metric-card.users .metric-icon {
      background: linear-gradient(135deg, #f59e0b, #d97706);
    }

    .metric-info {
      flex: 1;
    }

    .metric-value {
      font-size: 2.5rem;
      font-weight: 700;
      color: #1e293b;
      line-height: 1;
      margin-bottom: 4px;
    }

    .metric-label {
      font-size: 1rem;
      color: #64748b;
      font-weight: 500;
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 24px;
    }

    .chart-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(0, 0, 0, 0.05);
    }

    .chart-card mat-card-header {
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      border-bottom: 1px solid #e2e8f0;
      padding: 20px 24px;
    }

    .chart-card mat-card-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.2rem;
      font-weight: 600;
      color: #1e293b;
      margin: 0;
    }

    .chart-card mat-card-title mat-icon {
      color: #3b82f6;
      font-size: 24px;
    }

    .chart-card mat-card-content {
      padding: 24px;
    }

    .chart-container {
      min-height: 200px;
    }

    .status-chart {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .status-item {
      position: relative;
      min-height: 40px;
    }

    .status-bar {
      height: 40px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      transition: width 0.3s ease;
      min-width: 120px;
    }

    .status-item.approved .status-bar {
      background: linear-gradient(135deg, #10b981, #059669);
    }

    .status-item.pending .status-bar {
      background: linear-gradient(135deg, #f59e0b, #d97706);
    }

    .status-item.rejected .status-bar {
      background: linear-gradient(135deg, #ef4444, #dc2626);
    }

    .status-label {
      color: white;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 0.9rem;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .status-count {
      color: white;
      font-weight: 700;
      font-size: 1.1rem;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .risk-chart {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .risk-item {
      position: relative;
      padding: 12px 0;
    }

    .risk-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .risk-label {
      font-weight: 600;
      color: #1e293b;
    }

    .risk-count {
      font-weight: 700;
      color: #1e293b;
      font-size: 1.1rem;
    }

    .risk-bar {
      height: 8px;
      border-radius: 4px;
      transition: width 0.3s ease;
    }

    .risk-item.risk-high .risk-bar {
      background: linear-gradient(135deg, #ef4444, #dc2626);
    }

    .risk-item.risk-medium .risk-bar {
      background: linear-gradient(135deg, #f59e0b, #d97706);
    }

    .risk-item.risk-low .risk-bar {
      background: linear-gradient(135deg, #10b981, #059669);
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 24px;
    }

    .stats-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(0, 0, 0, 0.05);
    }

    .stats-card mat-card-header {
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      border-bottom: 1px solid #e2e8f0;
      padding: 20px 24px;
    }

    .stats-card mat-card-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.2rem;
      font-weight: 600;
      color: #1e293b;
      margin: 0;
    }

    .stats-card mat-card-title mat-icon {
      color: #3b82f6;
      font-size: 24px;
    }

    .stats-card mat-card-content {
      padding: 24px;
    }

    .stats-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .stat-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #f1f5f9;
    }

    .stat-row:last-child {
      border-bottom: none;
    }

    .stat-label {
      font-weight: 500;
      color: #64748b;
    }

    .stat-value {
      font-weight: 700;
      color: #1e293b;
      font-size: 1.1rem;
    }

    .stat-row.approved .stat-value {
      color: #10b981;
    }

    .stat-row.pending .stat-value {
      color: #f59e0b;
    }

    .stat-row.rejected .stat-value {
      color: #ef4444;
    }

    .activity-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .activity-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      background: #f8fafc;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .activity-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .activity-icon mat-icon {
      color: white;
      font-size: 20px;
    }

    .activity-content {
      flex: 1;
    }

    .activity-description {
      font-weight: 600;
      color: #1e293b;
      margin-bottom: 4px;
    }

    .activity-meta {
      display: flex;
      gap: 16px;
      font-size: 0.9rem;
      color: #64748b;
    }

    .activity-count {
      font-weight: 500;
    }

    .activity-date {
      opacity: 0.8;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .reports-container {
        padding: 16px;
      }

      .reports-header {
        flex-direction: column;
        text-align: center;
        gap: 16px;
      }

      .reports-header h1 {
        font-size: 2rem;
      }

      .metrics-grid {
        grid-template-columns: 1fr;
      }

      .charts-grid {
        grid-template-columns: 1fr;
      }

      .stats-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  standalone: false
})
export class ReportsComponent implements OnInit {
  reportData: ReportData | null = null;
  loading = false;

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadReportData();
  }

  loadReportData() {
    this.loading = true;
    const base = this.cfg.snapshot?.apiBaseUrl;
    const token = localStorage.getItem('fraudout_token');

    if (!base || !token) {
      this.loading = false;
      this.snackBar.open('Unable to load reports data', 'Close', { duration: 5000 });
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    // Fetch all report data in parallel
    Promise.all([
      this.http.get<any>(`${base}/admin/users/counts`, { headers }).toPromise(),
      this.http.get<any>(`${base}/admin/flags/counts`, { headers }).toPromise(),
      this.http.get<any>(`${base}/admin/flags?status=APPROVED`, { headers }).toPromise(),
      this.http.get<any>(`${base}/admin/flags?status=PENDING`, { headers }).toPromise(),
      this.http.get<any>(`${base}/admin/flags?status=REJECTED`, { headers }).toPromise()
    ]).then(([userCounts, flagCounts, approvedFlags, pendingFlags, rejectedFlags]) => {
      this.processReportData(userCounts, flagCounts, approvedFlags, pendingFlags, rejectedFlags);
      this.loading = false;
    }).catch((error) => {
      console.error('Error loading reports data:', error);
      this.loading = false;
      this.snackBar.open('Error loading reports data', 'Close', { duration: 5000 });
    });
  }

  private processReportData(userCounts: any, flagCounts: any, approvedFlags: any, pendingFlags: any, rejectedFlags: any) {
    const allFlags = [
      ...(approvedFlags?.flags || []),
      ...(pendingFlags?.flags || []),
      ...(rejectedFlags?.flags || [])
    ];

    // Get unique fraudsters from all flags
    const uniqueFraudsters = new Set();
    allFlags.forEach(flag => {
      if (flag.fraudster_id_number) {
        uniqueFraudsters.add(flag.fraudster_id_number);
      }
    });

    // Calculate risk levels for fraudsters based on approved flags
    const fraudstersByRisk = this.calculateRiskLevels(Array.from(uniqueFraudsters) as string[], approvedFlags?.flags || []);
    
    // Calculate flags by status
    const flagsByStatus = [
      { status: 'APPROVED', count: flagCounts?.approved || 0 },
      { status: 'PENDING', count: flagCounts?.pending || 0 },
      { status: 'REJECTED', count: flagCounts?.rejected || 0 }
    ];

    // Generate recent activity from all flags
    const recentActivity = this.generateRecentActivity(allFlags);

    this.reportData = {
      totalFraudsters: uniqueFraudsters.size,
      totalFlags: allFlags.length,
      approvedFlags: flagCounts?.approved || 0,
      pendingFlags: flagCounts?.pending || 0,
      rejectedFlags: flagCounts?.rejected || 0,
      totalUsers: (userCounts?.pending || 0) + (userCounts?.approved || 0) + (userCounts?.rejected || 0),
      approvedUsers: userCounts?.approved || 0,
      pendingUsers: userCounts?.pending || 0,
      rejectedUsers: userCounts?.rejected || 0,
      flagsByMonth: [], // Could be implemented with date grouping
      fraudstersByRisk,
      flagsByStatus,
      recentActivity
    };
  }

  private calculateRiskLevels(fraudsterIds: string[], approvedFlags: any[]): Array<{ risk: string; count: number }> {
    const riskCounts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    
    fraudsterIds.forEach(fraudsterId => {
      const fraudsterFlags = approvedFlags.filter(flag => flag.fraudster_id_number === fraudsterId);
      
      if (fraudsterFlags.length >= 5) {
        riskCounts.HIGH++;
      } else if (fraudsterFlags.length >= 2) {
        riskCounts.MEDIUM++;
      } else {
        riskCounts.LOW++;
      }
    });

    return [
      { risk: 'HIGH', count: riskCounts.HIGH },
      { risk: 'MEDIUM', count: riskCounts.MEDIUM },
      { risk: 'LOW', count: riskCounts.LOW }
    ];
  }

  private generateRecentActivity(flags: any[]): Array<{ type: string; description: string; date: string; count: number }> {
    const recentFlags = flags
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return recentFlags.map(flag => ({
      type: 'flag',
      description: `Flag ${flag.status.toLowerCase()} for ${flag.fraudster_id_number}`,
      date: flag.createdAt,
      count: 1
    }));
  }

  getPercentage(value: number, total: number): number {
    if (total === 0) return 0;
    const percentage = Math.round((value / total) * 100);
    // Ensure minimum 15% width for readability
    return Math.max(percentage, 15);
  }

  getApprovalRate(): number {
    if (!this.reportData || this.reportData.totalFlags === 0) return 0;
    return Math.round((this.reportData.approvedFlags / this.reportData.totalFlags) * 100);
  }

  getActivityIcon(type: string): string {
    switch (type) {
      case 'flag': return 'flag';
      case 'user': return 'person_add';
      case 'approval': return 'check_circle';
      default: return 'info';
    }
  }

  formatDate(dateString: string): string {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  }

  refreshData() {
    this.loadReportData();
  }
}
