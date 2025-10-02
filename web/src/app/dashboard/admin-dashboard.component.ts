import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AppConfigService } from '../core/services/app-config.service';

@Component({
  template: `
  <div class="admin-dashboard">
    <!-- Admin Hero Section -->
    <section class="admin-hero">
      <div class="hero-bg">
        <div class="bg-pattern"></div>
        <div class="hero-graphics">
          <div class="graphic-element gear-1">
            <mat-icon>settings</mat-icon>
          </div>
          <div class="graphic-element gear-2">
            <mat-icon>admin_panel_settings</mat-icon>
          </div>
          <div class="graphic-element shield">
            <mat-icon>security</mat-icon>
          </div>
        </div>
      </div>
      <div class="hero-content">
        <div class="hero-badge">
          <mat-icon>admin_panel_settings</mat-icon>
          <span>Administration Console</span>
        </div>
        <h1 class="hero-title">System <span class="gradient-text">Control Center</span></h1>
        <p class="hero-subtitle">Comprehensive oversight and management of all fraud detection activities, user accounts, and system operations.</p>
        <div class="hero-metrics">
          <div class="metric-pill">
            <mat-icon>trending_up</mat-icon>
            <span>System Health: Optimal</span>
          </div>
          <div class="metric-pill">
            <mat-icon>schedule</mat-icon>
            <span>Last Updated: Just now</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Critical Alerts Section -->
    <section class="alerts-section">
      <div class="alerts-grid">
        <mat-card class="alert-card critical" *ngIf="pendingUsers > 0">
          <div class="alert-header">
            <div class="alert-icon">
              <mat-icon>warning</mat-icon>
            </div>
            <div class="alert-badge">
              <mat-icon>priority_high</mat-icon>
            </div>
          </div>
          <div class="alert-content">
            <h3 class="alert-number">{{pendingUsers}}</h3>
            <p class="alert-label">Pending User Approvals</p>
            <div class="alert-action">
              <button mat-raised-button color="warn" routerLink="/admin/users">
                <mat-icon>person_add</mat-icon>
                Review Now
              </button>
            </div>
          </div>
          <div class="alert-pulse"></div>
        </mat-card>

        <mat-card class="alert-card warning" *ngIf="pendingFlags > 0">
          <div class="alert-header">
            <div class="alert-icon warning">
              <mat-icon>flag</mat-icon>
            </div>
            <div class="alert-badge warning">
              <mat-icon>pending</mat-icon>
            </div>
          </div>
          <div class="alert-content">
            <h3 class="alert-number">{{pendingFlags}}</h3>
            <p class="alert-label">Flags Awaiting Review</p>
            <div class="alert-action">
              <button mat-raised-button color="accent" routerLink="/admin/flags">
                <mat-icon>visibility</mat-icon>
                Review Queue
              </button>
            </div>
          </div>
        </mat-card>

        <mat-card class="alert-card info" *ngIf="systemLoad > 80">
          <div class="alert-header">
            <div class="alert-icon info">
              <mat-icon>info</mat-icon>
            </div>
            <div class="alert-badge info">
              <mat-icon>analytics</mat-icon>
            </div>
          </div>
          <div class="alert-content">
            <h3 class="alert-number">{{systemLoad}}%</h3>
            <p class="alert-label">System Load</p>
            <div class="alert-progress">
              <mat-progress-bar mode="determinate" [value]="systemLoad" color="primary"></mat-progress-bar>
            </div>
          </div>
        </mat-card>
      </div>
    </section>

    <!-- System Overview Cards -->
    <section class="overview-section">
      <div class="overview-grid">
        <mat-card class="overview-card users-card" (click)="navigateToUserManagement()">
          <div class="card-header">
            <div class="card-icon">
              <mat-icon>group</mat-icon>
            </div>
            <div class="card-info">
              <h3>User Management</h3>
              <p>Manage user accounts and permissions</p>
            </div>
            <div class="card-action">
              <mat-icon>arrow_forward</mat-icon>
            </div>
          </div>
          <div class="card-stats">
            <div class="stat">
              <div class="stat-number">{{totalUsers}}</div>
              <div class="stat-label">Total Users</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{pendingUsers}}</div>
              <div class="stat-label">Pending</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{approvedUsers}}</div>
              <div class="stat-label">Active</div>
            </div>
          </div>
          <div class="card-chart">
            <div class="mini-chart">
              <div class="chart-bars">
                <div class="bar" style="height: 60%; background: #10b981;"></div>
                <div class="bar" style="height: 80%; background: #10b981;"></div>
                <div class="bar" style="height: 45%; background: #10b981;"></div>
                <div class="bar" style="height: 90%; background: #10b981;"></div>
                <div class="bar" style="height: 70%; background: #10b981;"></div>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="overview-card flags-card" (click)="navigateToFlagManagement()">
          <div class="card-header">
            <div class="card-icon">
              <mat-icon>verified</mat-icon>
            </div>
            <div class="card-info">
              <h3>Flag Management</h3>
              <p>Review and approve fraud reports</p>
            </div>
            <div class="card-action">
              <mat-icon>arrow_forward</mat-icon>
            </div>
          </div>
          <div class="card-stats">
            <div class="stat">
              <div class="stat-number">{{totalFlags}}</div>
              <div class="stat-label">Total Flags</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{approvedFlags}}</div>
              <div class="stat-label">Approved</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{rejectedFlags}}</div>
              <div class="stat-label">Rejected</div>
            </div>
          </div>
          <div class="card-chart">
            <div class="approval-rate">
              <div class="rate-circle">
                <svg width="60" height="60" viewBox="0 0 42 42">
                  <circle cx="21" cy="21" r="18" fill="transparent" stroke="#e2e8f0" stroke-width="3"/>
                  <circle cx="21" cy="21" r="18" fill="transparent" stroke="#10b981" stroke-width="3"
                          stroke-dasharray="113" [attr.stroke-dashoffset]="getApprovalRateOffset()"
                          transform="rotate(-90 21 21)" class="progress-circle"/>
                </svg>
                <div class="rate-text">{{approvalRate}}%</div>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="overview-card analytics-card">
          <div class="card-header">
            <div class="card-icon">
              <mat-icon>analytics</mat-icon>
            </div>
            <div class="card-info">
              <h3>System Analytics</h3>
              <p>Performance and usage metrics</p>
            </div>
            <div class="card-action">
              <mat-icon>trending_up</mat-icon>
            </div>
          </div>
          <div class="card-stats">
            <div class="stat">
              <div class="stat-number">{{totalFraudsters}}</div>
              <div class="stat-label">Fraudsters</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{avgResponseTime}}</div>
              <div class="stat-label">Avg Response</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{uptime}}%</div>
              <div class="stat-label">Uptime</div>
            </div>
          </div>
          <div class="card-chart">
            <div class="system-status">
              <div class="status-indicators">
                <div class="status-item" *ngFor="let status of systemStatuses">
                  <div class="status-dot" [style.background]="status.color"></div>
                  <span>{{status.label}}</span>
                </div>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="overview-card security-card">
          <div class="card-header">
            <div class="card-icon">
              <mat-icon>security</mat-icon>
            </div>
            <div class="card-info">
              <h3>Security Center</h3>
              <p>Monitor security events and threats</p>
            </div>
            <div class="card-action">
              <mat-icon>shield</mat-icon>
            </div>
          </div>
          <div class="card-stats">
            <div class="stat">
              <div class="stat-number">{{securityEvents}}</div>
              <div class="stat-label">Events Today</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{threatLevel}}</div>
              <div class="stat-label">Threat Level</div>
            </div>
            <div class="stat">
              <div class="stat-number">{{lastScan}}</div>
              <div class="stat-label">Last Scan</div>
            </div>
          </div>
          <div class="card-chart">
            <div class="security-meter">
              <div class="meter-container">
                <div class="meter-labels">
                  <span>Low</span>
                  <span>Medium</span>
                  <span>High</span>
                </div>
                <div class="meter-bar">
                  <div class="meter-fill" [style.width.%]="getThreatLevelPercentage()"></div>
                </div>
              </div>
            </div>
          </div>
        </mat-card>
      </div>
    </section>

    <!-- Quick Actions -->
    <section class="quick-actions-section">
      <mat-card class="quick-actions-card">
        <mat-card-header>
          <mat-card-title>Administrative Actions</mat-card-title>
          <mat-card-subtitle>Frequently used management tools</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <div class="actions-grid">
            <button mat-raised-button class="admin-action-btn primary" routerLink="/admin/users">
              <mat-icon>person_add</mat-icon>
              <div class="action-info">
                <div class="action-title">User Approvals</div>
                <div class="action-desc">Review and approve new user registrations</div>
              </div>
            </button>

            <button mat-raised-button class="admin-action-btn secondary" routerLink="/admin/flags">
              <mat-icon>flag</mat-icon>
              <div class="action-info">
                <div class="action-title">Flag Reviews</div>
                <div class="action-desc">Review and approve submitted fraud reports</div>
              </div>
            </button>

            <button mat-raised-button class="admin-action-btn tertiary" routerLink="/analytics/reports">
              <mat-icon>assessment</mat-icon>
              <div class="action-info">
                <div class="action-title">System Reports</div>
                <div class="action-desc">Generate comprehensive system analytics</div>
              </div>
            </button>

            <button mat-raised-button class="admin-action-btn quaternary" routerLink="/settings">
              <mat-icon>settings</mat-icon>
              <div class="action-info">
                <div class="action-title">System Settings</div>
                <div class="action-desc">Configure system parameters and policies</div>
              </div>
            </button>
          </div>
        </mat-card-content>
      </mat-card>
    </section>
  </div>
  `,
  styles: [
    `.admin-dashboard{display:flex;flex-direction:column;gap:32px;padding:0}`,
    `.admin-hero{position:relative;padding:48px 32px;background:linear-gradient(135deg,#1e293b 0%,#334155 100%);border-radius:24px;margin-bottom:32px;overflow:hidden}`,
    `.hero-bg{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none}`,
    `.bg-pattern{position:absolute;top:0;left:0;width:100%;height:100%;background-image:radial-gradient(circle at 25% 25%,rgba(99,102,241,.1) 0%,transparent 50%),radial-gradient(circle at 75% 75%,rgba(139,92,246,.1) 0%,transparent 50%)}`,
    `.hero-graphics{position:absolute;top:0;left:0;width:100%;height:100%}`,
    `.graphic-element{position:absolute;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(10px)}`,
    `.gear-1{top:20%;right:15%;width:80px;height:80px;border-radius:50%;background:rgba(255,255,255,.05);animation:spin 20s linear infinite}`,
    `.gear-1 mat-icon{font-size:40px;color:rgba(255,255,255,.3)}`,
    `.gear-2{bottom:20%;left:20%;width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,.05);animation:spin 15s linear infinite reverse}`,
    `.gear-2 mat-icon{font-size:30px;color:rgba(255,255,255,.3)}`,
    `.shield{top:50%;right:10%;transform:translateY(-50%);width:100px;height:100px;border-radius:20px;background:linear-gradient(135deg,rgba(99,102,241,.1),rgba(139,92,246,.1));animation:float 8s ease-in-out infinite}`,
    `.shield mat-icon{font-size:50px;color:rgba(255,255,255,.4)}`,
    `.hero-content{position:relative;z-index:2;color:#fff}`,
    `.hero-badge{display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:20px;background:rgba(255,255,255,.15);backdrop-filter:blur(10px);font-size:14px;font-weight:500;margin-bottom:24px;width:fit-content}`,
    `.hero-badge mat-icon{font-size:18px}`,
    `.hero-title{font-size:48px;font-weight:800;margin:0 0 16px;line-height:1.1}`,
    `.gradient-text{background:linear-gradient(135deg,#10b981,#059669,#06b6d4);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}`,
    `.hero-subtitle{font-size:18px;opacity:.9;margin:0 0 32px;line-height:1.6;max-width:600px}`,
    `.hero-metrics{display:flex;gap:24px;flex-wrap:wrap}`,
    `.metric-pill{display:flex;align-items:center;gap:8px;padding:12px 20px;border-radius:25px;background:rgba(255,255,255,.1);backdrop-filter:blur(10px);font-size:14px;font-weight:500}`,
    `.metric-pill mat-icon{font-size:18px}`,
    `.alerts-section{margin-bottom:32px}`,
    `.alerts-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(350px,1fr));gap:24px}`,
    `.alert-card{position:relative;padding:24px;border-radius:20px;overflow:hidden;cursor:pointer;transition:all .3s cubic-bezier(0.4,0,0.2,1)}`,
    `.alert-card:hover{transform:translateY(-4px);box-shadow:0 20px 60px rgba(0,0,0,.15)}`,
    `.alert-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}`,
    `.alert-icon{display:flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:16px}`,
    `.alert-icon mat-icon{font-size:28px;color:#fff}`,
    `.alert-badge{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px}`,
    `.alert-badge mat-icon{font-size:16px;color:#fff}`,
    `.alert-content{flex:1}`,
    `.alert-number{font-size:36px;font-weight:800;color:#1f2937;margin:0}`,
    `.alert-label{font-size:14px;color:#6b7280;font-weight:500;margin:0 0 16px}`,
    `.alert-action{display:flex;justify-content:flex-end}`,
    `.alert-pulse{position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(45deg,transparent,rgba(220,38,38,.05));animation:pulse 2s infinite}`,
    `.critical{background:linear-gradient(135deg,#dc2626 0%,#b91c1c 100%);color:#fff}`,
    `.critical .alert-number,.critical .alert-label{color:#fff}`,
    `.warning{background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#fff}`,
    `.warning .alert-number,.warning .alert-label{color:#fff}`,
    `.info{background:linear-gradient(135deg,#0ea5e9 0%,#0284c7 100%);color:#fff}`,
    `.info .alert-number,.info .alert-label{color:#fff}`,
    `.overview-section{margin-bottom:32px}`,
    `.overview-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px}`,
    `.overview-card{position:relative;padding:24px;border-radius:20px;cursor:pointer;transition:all .3s cubic-bezier(0.4,0,0.2,1);overflow:hidden;border:1px solid #f1f5f9}`,
    `.overview-card:hover{transform:translateY(-8px);box-shadow:0 20px 60px rgba(0,0,0,.12)}`,
    `.overview-card::before{content:'';position:absolute;top:0;left:0;width:100%;height:4px;background:linear-gradient(90deg,#6366f1,#8b5cf6,#ec4899)}`,
    `.card-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}`,
    `.card-icon{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6)}`,
    `.card-icon mat-icon{color:#fff;font-size:24px}`,
    `.card-info{flex:1}`,
    `.card-info h3{font-size:18px;font-weight:600;color:#1f2937;margin:0 0 4px}`,
    `.card-info p{font-size:14px;color:#6b7280;margin:0}`,
    `.card-action{color:#9ca3af}`,
    `.card-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:20px}`,
    `.stat{text-align:center}`,
    `.stat-number{font-size:20px;font-weight:700;color:#1f2937;margin-bottom:4px}`,
    `.stat-label{font-size:12px;color:#6b7280;font-weight:500}`,
    `.card-chart{flex:1;display:flex;align-items:center;justify-content:center}`,
    `.mini-chart{display:flex;align-items:end;gap:4px;height:40px;justify-content:center}`,
    `.chart-bars{display:flex;align-items:end;gap:4px;height:40px}`,
    `.bar{width:8px;border-radius:4px;animation:barGrow 1s ease-out}`,
    `.approval-rate{display:flex;justify-content:center}`,
    `.rate-circle{position:relative}`,
    `.rate-text{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:600;color:#10b981}`,
    `.progress-circle{transition:stroke-dashoffset 1s ease-in-out}`,
    `.system-status{display:flex;justify-content:center}`,
    `.status-indicators{display:flex;gap:16px}`,
    `.status-item{display:flex;align-items:center;gap:8px;font-size:12px}`,
    `.status-dot{width:8px;height:8px;border-radius:50%}`,
    `.security-meter{display:flex;justify-content:center}`,
    `.meter-container{display:flex;flex-direction:column;align-items:center;gap:8px}`,
    `.meter-labels{display:flex;justify-content:space-between;width:120px;font-size:10px;color:#6b7280}`,
    `.meter-bar{width:120px;height:6px;background:#e2e8f0;border-radius:3px;overflow:hidden}`,
    `.meter-fill{height:100%;background:linear-gradient(90deg,#10b981,#059669);border-radius:3px;transition:width 1s ease-in-out}`,
    `.users-card:hover{border-color:#10b981}`,
    `.flags-card:hover{border-color:#6366f1}`,
    `.analytics-card:hover{border-color:#8b5cf6}`,
    `.security-card:hover{border-color:#f59e0b}`,
    `.quick-actions-section{margin-bottom:32px}`,
    `.quick-actions-card{border-radius:20px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)}`,
    `.actions-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}`,
    `.admin-action-btn{display:flex;align-items:center;gap:16px;padding:20px;border-radius:16px;border:none;cursor:pointer;transition:all .3s ease;width:100%;text-align:left;position:relative;overflow:hidden}`,
    `.admin-action-btn:hover{transform:translateY(-2px);box-shadow:0 8px 25px rgba(0,0,0,.15)}`,
    `.action-info{flex:1}`,
    `.action-title{font-size:16px;font-weight:600;color:#1f2937;margin:0 0 4px}`,
    `.action-desc{font-size:14px;color:#6b7280;margin:0}`,
    `.admin-action-btn.primary{background:linear-gradient(135deg,#dc2626 0%,#b91c1c 100%);color:#fff}`,
    `.admin-action-btn.primary .action-title,.admin-action-btn.primary .action-desc{color:#fff}`,
    `.admin-action-btn.secondary{background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff}`,
    `.admin-action-btn.secondary .action-title,.admin-action-btn.secondary .action-desc{color:#fff}`,
    `.admin-action-btn.tertiary{background:linear-gradient(135deg,#8b5cf6 0%,#7c3aed 100%);color:#fff}`,
    `.admin-action-btn.tertiary .action-title,.admin-action-btn.tertiary .action-desc{color:#fff}`,
    `.admin-action-btn.quaternary{background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#fff}`,
    `.admin-action-btn.quaternary .action-title,.admin-action-btn.quaternary .action-desc{color:#fff}`,
    `@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}`,
    `@keyframes float{0%,100%{transform:translateY(0px) rotate(0deg)}50%{transform:translateY(-15px) rotate(5deg)}}`,
    `@keyframes pulse{0%{opacity:1}50%{opacity:0.3}100%{opacity:1}}`,
    `@keyframes barGrow{0%{height:0}100%{height:var(--bar-height,20px)}}`
  ],
  standalone: false
})
export class AdminDashboardComponent implements OnInit {
  pendingUsers = 2;
  pendingFlags = 5;
  approvedFlags = 23;
  rejectedFlags = 3;
  totalUsers = 47;
  totalFraudsters = 12;
  totalFlags = 31;
  approvedUsers = 45;
  systemLoad = 67;
  approvalRate = 88;
  avgResponseTime = '1.2s';
  uptime = 99.9;
  securityEvents = 3;
  threatLevel = 'Low';
  lastScan = '2 min ago';

  systemStatuses = [
    { label: 'API', color: '#10b981' },
    { label: 'Database', color: '#10b981' },
    { label: 'Cache', color: '#f59e0b' },
    { label: 'Storage', color: '#10b981' }
  ];

  constructor(private http: HttpClient, private cfg: AppConfigService, private router: Router) {}

  ngOnInit(): void {
    this.loadAdminStats();
  }

  loadAdminStats() {
    const base = this.cfg.snapshot!.apiBaseUrl;

    // Load user stats
    this.http.get<any>(`${base}/admin/users`, { params: { status: 'PENDING' } }).subscribe(r => {
      this.pendingUsers = r.users?.length || 0;
    });

    // Load flag stats
    this.http.get<any>(`${base}/admin/flags`, { params: { status: 'ALL' } }).subscribe(r => {
      const flags = r.flags || [];
      this.pendingFlags = flags.filter((f: any) => f.status === 'PENDING').length;
      this.approvedFlags = flags.filter((f: any) => f.status === 'APPROVED').length;
      this.rejectedFlags = flags.filter((f: any) => f.status === 'REJECTED').length;
      this.totalFlags = flags.length;
    });

    // Load total counts (mock for now)
    this.totalUsers = 47; // Would be a separate endpoint
    this.totalFraudsters = 12; // Would be a separate endpoint
  }

  navigateToUserManagement() {
    this.router.navigate(['/admin/users']);
  }

  navigateToFlagManagement() {
    this.router.navigate(['/admin/flags']);
  }

  getApprovalRateOffset(): number {
    const rate = this.approvalRate;
    const circumference = 2 * Math.PI * 18;
    return circumference - (rate / 100) * circumference;
  }

  getThreatLevelPercentage(): number {
    const level = this.threatLevel.toLowerCase();
    switch (level) {
      case 'low': return 25;
      case 'medium': return 60;
      case 'high': return 85;
      default: return 25;
    }
  }
}


