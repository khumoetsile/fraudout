import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../services/app-config.service';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-sidebar',
  template: `
    <nav class="sidebar-navigation">
      <div class="nav-section">
        <h3 class="nav-section-title">Main</h3>
        <ul class="nav-list">
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/dashboard" class="nav-link">
              <div class="nav-icon">
                <mat-icon>dashboard</mat-icon>
              </div>
              <span class="nav-text">Dashboard</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active" *ngIf="isApproved">
            <a routerLink="/fraud/search" class="nav-link">
              <div class="nav-icon">
                <mat-icon>search</mat-icon>
              </div>
              <span class="nav-text">Search Fraudsters</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active" *ngIf="isApproved">
            <a routerLink="/fraud/flag" class="nav-link">
              <div class="nav-icon">
                <mat-icon>flag</mat-icon>
              </div>
              <span class="nav-text">Flag Fraudster</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active" *ngIf="isApproved">
            <a routerLink="/fraud/myflags" class="nav-link">
              <div class="nav-icon">
                <mat-icon>list</mat-icon>
              </div>
              <span class="nav-text">My Flags</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
        </ul>
      </div>

      <div class="nav-section" *ngIf="isAdmin">
        <h3 class="nav-section-title">Administration</h3>
        <ul class="nav-list">
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/admin/users" class="nav-link admin-link" (click)="onAdminLinkClick('/admin/users')">
              <div class="nav-icon">
                <mat-icon>group</mat-icon>
              </div>
              <span class="nav-text">User Approvals</span>
              <div class="nav-badge">{{pendingUsers}}</div>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/admin/flags" class="nav-link admin-link" (click)="onAdminLinkClick('/admin/flags')">
              <div class="nav-icon">
                <mat-icon>verified</mat-icon>
              </div>
              <span class="nav-text">Flag Approvals</span>
              <div class="nav-badge">{{pendingFlags}}</div>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/admin/comparisons" class="nav-link admin-link" (click)="onAdminLinkClick('/admin/comparisons')">
              <div class="nav-icon">
                <mat-icon>compare</mat-icon>
              </div>
              <span class="nav-text">Fake vs Real</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
        </ul>
      </div>

      <div class="nav-section" *ngIf="isAdmin">
        <h3 class="nav-section-title">Analytics</h3>
        <ul class="nav-list">
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/analytics" class="nav-link">
              <div class="nav-icon">
                <mat-icon>analytics</mat-icon>
              </div>
              <span class="nav-text">Reports</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
          <li class="nav-item" routerLinkActive="active">
            <a routerLink="/analytics/insights" class="nav-link">
              <div class="nav-icon">
                <mat-icon>insights</mat-icon>
              </div>
              <span class="nav-text">Insights</span>
              <div class="nav-indicator"></div>
            </a>
          </li>
        </ul>
      </div>
    </nav>
  `,
  styles: [
    `.sidebar-navigation{display:flex;flex-direction:column;gap:24px;padding:0 20px}`,
    `.nav-section{display:flex;flex-direction:column;gap:8px}`,
    `.nav-section-title{font-size:12px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin:0}`,
    `.nav-list{display:flex;flex-direction:column;gap:4px;padding:0;margin:0;list-style:none}`,
    `.nav-item{position:relative}`,
    `.nav-link{display:flex;align-items:center;gap:16px;padding:12px 16px;border-radius:12px;color:#e2e8f0;text-decoration:none;transition:all .3s cubic-bezier(0.4,0,0.2,1);position:relative;overflow:hidden}`,
    `.nav-link:hover{background:rgba(255,255,255,.08);color:#fff}`,
    `.nav-link.active{background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;box-shadow:0 4px 12px rgba(99,102,241,.3)}`,
    `.nav-icon{display:flex;align-items:center;justify-content:center;width:20px;height:20px}`,
    `.nav-icon mat-icon{font-size:20px;height:20px;width:20px}`,
    `.nav-text{font-size:14px;font-weight:500;white-space:nowrap}`,
    `.nav-indicator{position:absolute;left:0;top:50%;transform:translateY(-50%);width:3px;height:24px;background:#6366f1;border-radius:0 4px 4px 0;opacity:0;transition:all .3s ease}`,
    `.nav-link.active .nav-indicator{opacity:1}`,
    `.admin-link{position:relative}`,
    `.nav-badge{position:absolute;top:8px;right:8px;background:#dc2626;color:#fff;font-size:10px;font-weight:600;padding:2px 6px;border-radius:10px;min-width:16px;height:16px;display:flex;align-items:center;justify-content:center}`,
    `.nav-section:last-child{margin-top:auto}`
  ],
  standalone: false
})
export class SidebarComponent implements OnInit, OnDestroy {
  pendingUsers = 0;
  pendingFlags = 0;
  role: 'ADMIN' | 'USER' = 'USER';
  status: 'APPROVED' | 'PENDING' | 'REJECTED' | '' = '';
  private refreshSubscription?: Subscription;

  get isAdmin(): boolean { return this.role === 'ADMIN'; }
  get isApproved(): boolean { return this.status === 'APPROVED'; }

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService
  ) {}

  ngOnInit() {
    this.loadUserInfo();
    this.loadPendingCounts();
    
    // Set up periodic refresh every 30 seconds
    this.refreshSubscription = interval(30000).subscribe(() => {
      if (this.isAdmin) {
        this.loadPendingCounts();
      }
    });
    
    // Also listen for storage changes in case user logs in/out in another tab
    window.addEventListener('storage', () => {
      this.loadUserInfo();
      if (this.isAdmin) {
        this.loadPendingCounts();
      }
    });
  }

  ngOnDestroy() {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

  private loadUserInfo() {
    const storedRole = localStorage.getItem('fraudout_role');
    const storedStatus = localStorage.getItem('fraudout_status');
    
    if (storedRole === 'ADMIN' || storedRole === 'USER') {
      this.role = storedRole as any;
    }
    if (storedStatus === 'APPROVED' || storedStatus === 'PENDING' || storedStatus === 'REJECTED') {
      this.status = storedStatus as any;
    }
  }

  loadPendingCounts() {
    if (!this.isAdmin) {
      this.pendingUsers = 0;
      this.pendingFlags = 0;
      return;
    }

    const base = this.cfg.snapshot?.apiBaseUrl;
    const token = localStorage.getItem('fraudout_token');

    if (!base || !token) {
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    // Fetch pending users count
    this.http.get<any>(`${base}/admin/users/counts`, { headers }).subscribe({
      next: (response) => {
        this.pendingUsers = response.pending || 0;
      },
      error: (error) => {
        console.error('Error loading pending users count:', error);
        this.pendingUsers = 0;
      }
    });

    // Fetch pending flags count
    this.http.get<any>(`${base}/admin/flags/counts`, { headers }).subscribe({
      next: (response) => {
        this.pendingFlags = response.pending || 0;
      },
      error: (error) => {
        console.error('Error loading pending flags count:', error);
        this.pendingFlags = 0;
      }
    });
  }

  onAdminLinkClick(route: string) {
    // Admin link clicked - navigation handled by router
    // Refresh counts when navigating to admin pages
    if (this.isAdmin) {
      this.loadPendingCounts();
    }
  }

  // Public method to refresh counts (can be called from other components)
  refreshCounts() {
    this.loadPendingCounts();
  }
}


