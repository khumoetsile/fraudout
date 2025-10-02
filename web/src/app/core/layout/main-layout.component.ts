import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../services/app-config.service';
import { NotificationsService } from '../services/notifications.service';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-main-layout',
  template: `
  <div class="app-container">
    <mat-sidenav-container class="app-shell">
      <mat-sidenav #sidenav mode="side" opened class="sidebar">
        <div class="sidebar-content">
          <div class="sidebar-header">
            <div class="logo-container">
              <div class="logo-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" fill="#fff"/>
                  <path d="M9 12L11 14L15 10" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <div class="logo-text">
                <span class="logo-title">Fraud Detection</span>
                <span class="logo-subtitle">Security Platform</span>
              </div>
            </div>
          </div>

          <div class="sidebar-nav">
            <app-sidebar></app-sidebar>
          </div>

          <div class="sidebar-footer">
            <div class="user-profile">
              <div class="user-avatar">
                <mat-icon>account_circle</mat-icon>
              </div>
              <div class="user-info">
                <div class="user-name">{{ getFullName() }}</div>
                <div class="user-role">{{ user?.role === 'ADMIN' ? 'Administrator' : 'Security Analyst' }}</div>
              </div>
            </div>
          </div>
        </div>
      </mat-sidenav>

      <mat-sidenav-content class="main-content">
        <header class="app-header">
          <div class="header-left">
            <button mat-icon-button (click)="sidenav.toggle()" class="menu-toggle">
              <mat-icon>menu</mat-icon>
            </button>
            <div class="page-info">
              <h1 class="page-title">{{currentTitle}}</h1>
              <div class="page-breadcrumb">
                <mat-icon class="breadcrumb-icon">home</mat-icon>
                <span>Dashboard</span>
                <mat-icon class="breadcrumb-separator">chevron_right</mat-icon>
                <span>{{currentBreadcrumb}}</span>
              </div>
            </div>
          </div>

          <div class="header-center">
            <div class="search-container">
              <mat-icon class="search-icon">search</mat-icon>
              <input type="text" placeholder="Search fraudsters, reports..." class="search-input">
            </div>
          </div>

          <div class="header-right">
            <div class="header-actions">
              <app-notifications-bell></app-notifications-bell>

              <button mat-icon-button class="header-btn" matTooltip="Settings">
                <mat-icon>settings</mat-icon>
              </button>

              <button mat-icon-button class="header-btn profile-btn" [matMenuTriggerFor]="profileMenu">
                <div class="profile-indicator">
                  <mat-icon>account_circle</mat-icon>
                  <div class="online-status"></div>
                </div>
              </button>

              <mat-menu #profileMenu="matMenu" class="profile-menu">
                <div class="profile-menu-header">
                  <div class="profile-menu-user">
                    <div class="profile-menu-avatar">{{ getUserInitials() }}</div>
                    <div class="profile-menu-info">
                      <div class="profile-menu-name">{{ getFullName() }}</div>
                      <div class="profile-menu-email">{{ user?.email || 'admin@fraudout.local' }}</div>
                    </div>
                  </div>
                </div>
                <mat-divider></mat-divider>
                <button mat-menu-item routerLink="/profile">
                  <mat-icon>person</mat-icon>
                  <span>Profile</span>
                </button>
                <mat-divider></mat-divider>
                <button mat-menu-item class="logout-btn" (click)="logout()">
                  <mat-icon>logout</mat-icon>
                  <span>Logout</span>
                </button>
              </mat-menu>
            </div>
          </div>
        </header>

        <main class="page-main">
          <div class="page-container">
            <router-outlet></router-outlet>
          </div>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  </div>
  `,
  styles: [
    `.app-container{width:100vw;height:100vh;overflow:hidden}`,
    `.app-shell{height:100%;display:flex}`,
    `.sidebar{width:300px;background:linear-gradient(135deg,#1e293b 0%,#334155 100%);color:#fff;box-shadow:4px 0 20px rgba(0,0,0,.15);border-right:1px solid rgba(255,255,255,.1)}`,
    `.sidebar-content{display:flex;flex-direction:column;height:100%}`,
    `.sidebar-header{padding:24px 20px 20px;border-bottom:1px solid rgba(255,255,255,.1)}`,
    `.logo-container{display:flex;align-items:center;gap:16px}`,
    `.logo-icon{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:16px;background:linear-gradient(135deg,#6366f1,#8b5cf6);box-shadow:0 4px 12px rgba(99,102,241,.3)}`,
    `.logo-text{display:flex;flex-direction:column}`,
    `.logo-title{font-size:20px;font-weight:700;color:#fff;letter-spacing:-0.5px}`,
    `.logo-subtitle{font-size:12px;color:#94a3b8;font-weight:500}`,
    `.sidebar-nav{flex:1;padding:20px 0;overflow-y:auto}`,
    `.sidebar-footer{padding:20px;border-top:1px solid rgba(255,255,255,.1)}`,
    `.user-profile{display:flex;align-items:center;gap:12px}`,
    `.user-avatar{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6)}`,
    `.user-avatar mat-icon{color:#fff;font-size:20px}`,
    `.user-info{flex:1}`,
    `.user-name{font-size:14px;font-weight:600;color:#fff}`,
    `.user-role{font-size:12px;color:#94a3b8}`,
    `.main-content{display:flex;flex-direction:column;flex:1;background:#f8fafc}`,
    `.app-header{display:flex;align-items:center;justify-content:space-between;padding:0 32px;height:72px;background:#fff;border-bottom:1px solid #e2e8f0;box-shadow:0 1px 3px rgba(0,0,0,.1);z-index:10}`,
    `.header-left{display:flex;align-items:center;gap:24px}`,
    `.menu-toggle{color:#64748b}`,
    `.page-info{display:flex;flex-direction:column;gap:4px}`,
    `.page-title{font-size:24px;font-weight:700;color:#1e293b;margin:0}`,
    `.page-breadcrumb{display:flex;align-items:center;gap:8px;font-size:14px;color:#64748b}`,
    `.breadcrumb-icon{font-size:18px}`,
    `.breadcrumb-separator{font-size:16px}`,
    `.header-center{display:flex;align-items:center;flex:1;max-width:500px;margin:0 32px}`,
    `.search-container{position:relative;display:flex;align-items:center;width:100%;max-width:400px}`,
    `.search-icon{position:absolute;left:16px;color:#94a3b8;font-size:20px}`,
    `.search-input{width:100%;height:44px;padding:0 16px 0 48px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;font-size:14px;color:#1e293b;outline:none;transition:all .2s ease}`,
    `.search-input:focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.1)}`,
    `.search-input::placeholder{color:#94a3b8}`,
    `.header-right{display:flex;align-items:center}`,
    `.header-actions{display:flex;align-items:center;gap:8px}`,
    `.header-btn{color:#64748b;padding:8px;border-radius:8px;transition:all .2s ease}`,
    `.header-btn:hover{background:#f1f5f9}`,
    `.profile-indicator{position:relative;display:flex;align-items:center;justify-content:center}`,
    `.profile-indicator mat-icon{font-size:24px}`,
    `.online-status{position:absolute;bottom:0;right:0;width:8px;height:8px;border-radius:50%;background:#10b981;border:2px solid #fff}`,
    `.profile-menu{min-width:280px;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.15)}`,
    `.profile-menu-header{padding:20px 16px 16px}`,
    `.profile-menu-user{display:flex;align-items:center;gap:12px}`,
    `.profile-menu-avatar{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-weight:600;font-size:18px}`,
    `.profile-menu-info{flex:1}`,
    `.profile-menu-name{font-size:16px;font-weight:600;color:#1e293b}`,
    `.profile-menu-email{font-size:14px;color:#64748b}`,
    `.logout-btn{color:#dc2626}`,
    `.page-main{display:flex;flex-direction:column;flex:1;overflow:hidden}`,
    `.page-container{flex:1;padding:32px;overflow-y:auto;background:#f8fafc}`
  ],
  standalone: false
})
export class MainLayoutComponent implements OnInit {
  currentTitle = 'Dashboard';
  currentBreadcrumb = 'Dashboard';
  user: any = null;
  
  constructor(
    private router: Router,
    private http: HttpClient,
    private cfg: AppConfigService,
    private notificationsService: NotificationsService
  ) {}

  ngOnInit() {
    this.loadUserInfo();
    this.setupRouteTracking();
  }

  private setupRouteTracking() {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updateBreadcrumb(event.url);
      });
    
    // Set initial breadcrumb
    this.updateBreadcrumb(this.router.url);
  }

  private updateBreadcrumb(url: string) {
    const routeMap: { [key: string]: { title: string; breadcrumb: string } } = {
      '/dashboard': { title: 'Dashboard', breadcrumb: 'Dashboard' },
      '/fraud/search': { title: 'Search Fraudsters', breadcrumb: 'Search' },
      '/fraud/flag': { title: 'Flag Fraudster', breadcrumb: 'Flag Fraudster' },
      '/fraud/myflags': { title: 'My Flags', breadcrumb: 'My Flags' },
      '/admin/users': { title: 'User Approvals', breadcrumb: 'User Approvals' },
      '/admin/flags': { title: 'Flag Approvals', breadcrumb: 'Flag Approvals' },
      '/admin/comparisons': { title: 'Fake vs Real', breadcrumb: 'Fake vs Real' },
      '/analytics': { title: 'Analytics & Reports', breadcrumb: 'Analytics & Reports' },
      '/analytics/insights': { title: 'Insights', breadcrumb: 'Insights' },
      '/profile': { title: 'Profile', breadcrumb: 'Profile' }
    };

    const routeInfo = routeMap[url] || { title: 'Dashboard', breadcrumb: 'Dashboard' };
    this.currentTitle = routeInfo.title;
    this.currentBreadcrumb = routeInfo.breadcrumb;
  }

  loadUserInfo() {
    const base = this.cfg.snapshot?.apiBaseUrl;
    const token = localStorage.getItem('fraudout_token');

    if (!base || !token) {
      // Fallback to localStorage data
      this.user = {
        first_name: 'Admin',
        last_name: 'User',
        email: 'admin@fraudout.local',
        role: localStorage.getItem('fraudout_role') || 'ADMIN'
      };
      return;
    }

    this.http.get<any>(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    }).subscribe({
      next: (response) => {
        this.user = response.user;
      },
      error: (error) => {
        console.error('Error loading user info:', error);
        // Fallback to localStorage data
        this.user = {
          first_name: 'Admin',
          last_name: 'User',
          email: 'admin@fraudout.local',
          role: localStorage.getItem('fraudout_role') || 'ADMIN'
        };
      }
    });
  }

  getUserInitials(): string {
    if (!this.user) return 'AU';
    return `${this.user.first_name?.charAt(0) || ''}${this.user.last_name?.charAt(0) || ''}`.toUpperCase();
  }

  getFullName(): string {
    if (!this.user) return 'Admin User';
    return `${this.user.first_name || ''} ${this.user.last_name || ''}`.trim() || 'Admin User';
  }

  logout() {
    try {
      localStorage.removeItem('fraudout_token');
      localStorage.removeItem('fraudout_role');
      localStorage.removeItem('fraudout_status');
      localStorage.removeItem('fraudout_user_id');
      
      // Clean up notifications service
      if (this.notificationsService) {
        this.notificationsService.clearLocalNotifications();
        this.notificationsService.destroy();
      }
    } finally {
      this.router.navigate(['/auth/login']);
    }
  }
}


