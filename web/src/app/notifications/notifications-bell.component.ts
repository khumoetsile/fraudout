import { Component, OnDestroy, OnInit } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Router } from '@angular/router';
import { AppConfigService, NotificationMessage } from '../core/services/app-config.service';
import { NotificationsService } from '../core/services/notifications.service';

@Component({
  selector: 'app-notifications-bell',
  template: `
    <div class="notifications-bell-container">
      <button mat-icon-button class="bell-button" [matBadge]="unread"
              matBadgeColor="warn" (click)="togglePanel()"
              [class.has-unread]="unread > 0">

        <div class="bell-wrapper">
          <mat-icon class="bell-icon" [class.unread]="unread > 0">notifications</mat-icon>
          <div class="notification-indicator" *ngIf="unread > 0">
            <div class="pulse-ring"></div>
            <div class="pulse-dot"></div>
          </div>
        </div>
      </button>

      <div class="notifications-dropdown" *ngIf="open" [@fadeInOut] [class.open]="open">
        <div class="dropdown-header">
          <div class="header-info">
            <h3>Notifications</h3>
            <div class="unread-count" *ngIf="unread > 0">
              <mat-icon>radio_button_checked</mat-icon>
              <span>{{unread}} new</span>
            </div>
            <div class="all-read" *ngIf="unread === 0">
              <mat-icon>check_circle</mat-icon>
              <span>All caught up!</span>
            </div>
          </div>
          <div class="header-actions">
            <button mat-icon-button (click)="markAllRead()" matTooltip="Mark all read">
              <mat-icon>done_all</mat-icon>
            </button>
            <button mat-icon-button [matMenuTriggerFor]="settingsMenu" matTooltip="Settings">
              <mat-icon>settings</mat-icon>
            </button>
          </div>
        </div>

        <div class="notifications-list" #notificationsContainer>
          <div class="notification-item" *ngFor="let notification of notifications; let i = index"
               [class.unread]="!notification.read"
               [class]="notification.priority"
               [class.clickable]="isClickable(notification)"
               [@slideIn]="{ value: '', params: { delay: i * 50 } }"
               (click)="handleNotificationClick(notification)">

            <div class="notification-avatar">
              <div class="avatar-container" [style.background]="getPriorityColor(notification.priority)">
                <mat-icon>{{notification.icon}}</mat-icon>
              </div>
              <div class="unread-badge" *ngIf="!notification.read"></div>
            </div>

            <div class="notification-content">
              <div class="notification-header">
                <h4 class="notification-title">{{notification.title}}</h4>
                <div class="notification-meta">
                  <span class="notification-time" [title]="getFullTimestamp(notification)">
                    {{ formatTimeAgo(notification.time) }}
                  </span>
                  <span class="notification-priority" [class]="'priority-' + notification.priority">
                    {{ notification.priority | titlecase }}
                  </span>
                </div>
              </div>
              <p class="notification-message">{{notification.message}}</p>
              <div class="notification-actions" *ngIf="notification.actions">
                <button mat-stroked-button size="small"
                        *ngFor="let action of notification.actions"
                        (click)="handleAction(action, notification); $event.stopPropagation()">
                  {{action.label}}
                </button>
              </div>
            </div>

            <div class="notification-controls">
              <button mat-icon-button (click)="markAsRead(notification.id); $event.stopPropagation()" matTooltip="Mark as read">
                <mat-icon>visibility</mat-icon>
              </button>
              <button mat-icon-button (click)="dismiss(notification.id); $event.stopPropagation()" matTooltip="Dismiss">
                <mat-icon>close</mat-icon>
              </button>
            </div>
          </div>

          <div class="empty-notifications" *ngIf="notifications.length === 0" [@fadeIn]>
            <mat-icon class="empty-icon">notifications_off</mat-icon>
            <h4>No notifications</h4>
            <p>You're all caught up! New notifications will appear here.</p>
          </div>
        </div>

        <div class="dropdown-footer" *ngIf="notifications.length > 0">
          <button mat-button (click)="viewAll()">
            <mat-icon>visibility</mat-icon>
            View All Notifications
          </button>
          <button mat-button (click)="clearAll()">
            <mat-icon>clear_all</mat-icon>
            Clear All
          </button>
        </div>
      </div>

      <!-- Settings Menu -->
      <mat-menu #settingsMenu="matMenu" class="settings-menu">
        <div class="menu-header">
          <mat-icon>settings</mat-icon>
          <span>Notification Settings</span>
        </div>
        <mat-divider></mat-divider>
        <button mat-menu-item>
          <mat-icon>notifications</mat-icon>
          <span>Alert Preferences</span>
        </button>
        <button mat-menu-item>
          <mat-icon>email</mat-icon>
          <span>Email Settings</span>
        </button>
        <button mat-menu-item>
          <mat-icon>volume_off</mat-icon>
          <span>Do Not Disturb</span>
        </button>
        <mat-divider></mat-divider>
        <button mat-menu-item>
          <mat-icon>help</mat-icon>
          <span>Help & Support</span>
        </button>
      </mat-menu>

      <!-- Backdrop -->
      <div class="dropdown-backdrop" *ngIf="open" (click)="closePanel()"></div>
    </div>
  `,
  styles: [
    `.notifications-bell-container{position:relative}`,
    `.bell-button{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:16px;transition:all .3s cubic-bezier(0.4,0,0.2,1);position:relative}`,
    `.bell-button:hover{background:rgba(99,102,241,.1)}`,
    `.bell-button.has-unread{background:linear-gradient(135deg,rgba(99,102,241,.1),rgba(139,92,246,.1))}`,
    `.bell-wrapper{position:relative}`,
    `.bell-icon{font-size:24px;color:#64748b;transition:all .3s ease}`,
    `.has-unread .bell-icon{color:#6366f1;animation:bellShake 0.5s ease-in-out}`,
    `.notification-indicator{position:absolute;top:-4px;right:-4px}`,
    `.pulse-ring{position:absolute;top:-8px;left:-8px;width:24px;height:24px;border:2px solid #ef4444;border-radius:50%;animation:pulseRing 2s infinite}`,
    `.pulse-dot{position:absolute;top:0;left:0;width:8px;height:8px;background:#ef4444;border-radius:50%;animation:pulseDot 2s infinite}`,
    // Fix Material badge positioning
    `::ng-deep .mat-badge-content{position:absolute;top:-8px;right:-8px;min-width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;background:#ef4444;color:#fff;font-size:12px;font-weight:500;padding:0;box-sizing:border-box;display:flex;align-items:center;justify-content:center;transform:translate(50%,-50%);z-index:1000}`,
    `::ng-deep .mat-badge-hidden .mat-badge-content{display:none}`,
    `.notifications-dropdown{position:absolute;top:calc(100% + 8px);right:0;width:480px;background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.15);z-index:1000;opacity:0;transform:translateY(-10px);transition:all .3s cubic-bezier(0.4,0,0.2,1);pointer-events:none}`,
    `.notifications-dropdown.open{opacity:1;transform:translateY(0);pointer-events:all}`,
    `.dropdown-backdrop{position:fixed;top:0;left:0;width:100%;height:100%;z-index:999;pointer-events:all}`,
    `.dropdown-header{display:flex;align-items:center;justify-content:space-between;padding:24px 24px 16px;border-bottom:1px solid #f1f5f9}`,
    `.header-info{display:flex;align-items:center;gap:16px;flex:1}`,
    `.header-info h3{font-size:20px;font-weight:600;color:#1f2937;margin:0}`,
    `.unread-count,.all-read{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500}`,
    `.unread-count{color:#ef4444}`,
    `.all-read{color:#10b981}`,
    `.header-actions{display:flex;align-items:center;gap:4px}`,
    `.notifications-list{max-height:400px;overflow-y:auto;padding:8px}`,
    `.notification-item{display:flex;align-items:flex-start;gap:16px;padding:16px;border-radius:16px;margin-bottom:8px;transition:all .3s ease;position:relative}`,
    `.notification-item:hover{background:#f8fafc}`,
    `.notification-item.clickable{cursor:pointer}`,
    `.notification-item.clickable:hover{background:#f1f5f9;transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.1)}`,
    `.notification-item.unread{background:linear-gradient(135deg,rgba(99,102,241,.05),rgba(139,92,246,.05))}`,
    `.notification-item.high{background:linear-gradient(135deg,rgba(239,68,68,.05),rgba(220,38,38,.05))}`,
    `.notification-item.medium{background:linear-gradient(135deg,rgba(245,158,11,.05),rgba(217,119,6,.05))}`,
    `.notification-avatar{position:relative}`,
    `.avatar-container{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:16px}`,
    `.avatar-container mat-icon{font-size:24px;color:#fff}`,
    `.unread-badge{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:50%;background:#ef4444;border:2px solid #fff}`,
    `.notification-content{flex:1;min-width:0}`,
    `.notification-header{margin-bottom:8px}`,
    `.notification-title{font-size:15px;font-weight:600;color:#1f2937;margin:0;line-height:1.4}`,
    `.notification-meta{display:flex;align-items:center;gap:12px;margin-top:4px}`,
    `.notification-time{font-size:13px;color:#6b7280}`,
    `.notification-priority{font-size:11px;padding:2px 8px;border-radius:10px;font-weight:600;text-transform:uppercase}`,
    `.notification-message{font-size:14px;color:#4b5563;line-height:1.5;margin:0 0 12px}`,
    `.notification-actions{display:flex;gap:8px;flex-wrap:wrap}`,
    `.notification-controls{display:flex;flex-direction:column;gap:4px;opacity:0;transform:translateX(10px);transition:all .3s ease}`,
    `.notification-item:hover .notification-controls{opacity:1;transform:translateX(0)}`,
    `.notification-controls button{width:32px;height:32px;color:#9ca3af}`,
    `.empty-notifications{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 24px;text-align:center}`,
    `.empty-icon{font-size:64px;height:64px;width:64px;color:#d1d5db;margin-bottom:16px}`,
    `.empty-notifications h4{font-size:18px;font-weight:600;color:#374151;margin:0 0 8px}`,
    `.empty-notifications p{font-size:14px;color:#6b7280;margin:0}`,
    `.dropdown-footer{display:flex;justify-content:space-between;padding:16px 24px;border-top:1px solid #f1f5f9;background:#fafafa}`,
    `.dropdown-footer button{display:flex;align-items:center;gap:8px;color:#6366f1;font-weight:500}`,
    `.dropdown-footer button mat-icon{font-size:18px}`,
    `.settings-menu{max-width:280px;border-radius:16px}`,
    `.menu-header{display:flex;align-items:center;gap:12px;padding:16px;font-weight:600;color:#374151}`,
    `.menu-header mat-icon{font-size:20px;color:#6366f1}`,
    // Priority colors
    `.high .notification-priority{background:#fecaca;color:#dc2626}`,
    `.medium .notification-priority{background:#fef3c7;color:#d97706}`,
    `.low .notification-priority{background:#d1fae5;color:#059669}`,
    // Avatar colors
    `.high .avatar-container{background:linear-gradient(135deg,#ef4444,#dc2626)}`,
    `.medium .avatar-container{background:linear-gradient(135deg,#f59e0b,#d97706)}`,
    `.low .avatar-container{background:linear-gradient(135deg,#10b981,#059669)}`,
    `@keyframes bellShake{0%,100%{transform:rotate(0deg)}25%{transform:rotate(15deg)}75%{transform:rotate(-15deg)}}`,
    `@keyframes pulseRing{0%{transform:scale(0.33);opacity:1}40%,50%{opacity:1}100%{opacity:0;transform:scale(1.2)}}`,
    `@keyframes pulseDot{0%,100%{opacity:1}50%{opacity:0.5}}`
  ],
  animations: [
    trigger('fadeInOut', [
      state('void', style({ opacity: 0, transform: 'translateY(-10px)' })),
      state('*', style({ opacity: 1, transform: 'translateY(0)' })),
      transition('void => *', animate('300ms cubic-bezier(0.4,0,0.2,1)')),
      transition('* => void', animate('200ms ease-in'))
    ]),
    trigger('slideIn', [
      state('void', style({ opacity: 0, transform: 'translateX(-20px)' })),
      state('*', style({ opacity: 1, transform: 'translateX(0)' })),
      transition('void => *', animate('300ms ease-out'))
    ])
  ],
  standalone: false
})
export class NotificationsBellComponent implements OnInit, OnDestroy {
  unread = 0;
  open = false;
  notifications: NotificationMessage[] = [];
  private updateTimeInterval: any;

  constructor(
    private cfg: AppConfigService,
    private notificationsService: NotificationsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Subscribe to notifications service
    this.notificationsService.notifications$.subscribe(notifications => {
      this.notifications = notifications;
    });

    this.notificationsService.unreadCount$.subscribe(count => {
      this.unread = count;
    });

    // Update relative times every minute
    this.updateTimeInterval = setInterval(() => {
      this.updateRelativeTimes();
    }, 60000);
  }

  private updateRelativeTimes() {
    // Update time displays if needed
    // Since we're using static time strings, this might not be necessary
    // But we could recalculate time-ago for very recent notifications
  }

  formatTimeAgo(time: string | Date): string {
    // Parse the time and format it
    try {
      if (time instanceof Date) {
        return this.getTimeAgo(time);
      } else {
        const date = new Date(time);
        return this.getTimeAgo(date);
      }
    } catch {
      return String(time); // Fallback to string representation
    }
  }

  private getTimeAgo(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
  }

  getFullTimestamp(notification: NotificationMessage): string {
    try {
      if (notification.time instanceof Date) {
        return notification.time.toLocaleString();
      } else {
        return new Date(notification.time).toLocaleString();
      }
    } catch {
      return String(notification.time);
    }
  }

  togglePanel() {
    this.open = !this.open;
  }

  closePanel() {
    this.open = false;
  }

  markAllRead() {
    this.notificationsService.markAllAsRead();
  }

  // Check if notification is clickable based on its type
  isClickable(notification: NotificationMessage): boolean {
    return notification.type === 'FLAG_APPROVED' || 
           notification.type === 'FLAG_REJECTED' || 
           notification.type === 'NEW_FRAUD_ALERT';
  }

  // Handle notification click - navigate to relevant page and mark as read
  handleNotificationClick(notification: NotificationMessage) {
    if (!this.isClickable(notification)) {
      return;
    }

    // Debug: Log notification data
    console.log('Notification clicked:', {
      type: notification.type,
      payload: notification.payload,
      idNumber: notification.payload?.idNumber,
      flagId: notification.payload?.flagId
    });

    // Mark as read first
    this.notificationsService.markAsRead(notification.id);

    // Navigate based on notification type and payload
    if (notification.payload?.idNumber) {
      // Navigate to fraudster details page using the ID number (prioritize fraudster view)
      console.log('Navigating to fraudster details:', notification.payload.idNumber);
      this.router.navigate(['/fraud', notification.payload.idNumber]);
    } else if (notification.payload?.flagId && notification.type === 'FLAG_APPROVED' && !notification.payload?.idNumber) {
      // Only navigate to flag details if it's a flag notification without fraudster ID
      console.log('Navigating to flag details:', notification.payload.flagId);
      this.router.navigate(['/admin/flags', notification.payload.flagId]);
    } else {
      // Fallback to search page
      console.log('No idNumber found, navigating to search page');
      this.router.navigate(['/fraud']);
    }

    // Close the notification panel
    this.open = false;
  }

  markAsRead(id: number) {
    this.notificationsService.markAsRead(id);
  }

  dismiss(id: number) {
    this.notificationsService.dismiss(id);
  }

  clearAll() {
    this.notificationsService.clearAll();
  }

  viewAll() {
    this.closePanel();
    // Navigate to full notifications page
  }

  handleAction(action: any, notification: any) {
    // Handle notification actions
    console.log('Action:', action, 'Notification:', notification);

    // Close the panel after action
    this.closePanel();

    // You could emit an event or call a service method here
    // For now, just show a snackbar
    this.notificationsService['snackBar'].open(
      `Action "${action.label}" triggered for: ${notification.title}`,
      'Close',
      { duration: 3000 }
    );
  }

  getPriorityColor(priority: string): string {
    const colors: { [key: string]: string } = {
      high: 'linear-gradient(135deg, #ef4444, #dc2626)',
      medium: 'linear-gradient(135deg, #f59e0b, #d97706)',
      low: 'linear-gradient(135deg, #10b981, #059669)'
    };
    return colors[priority] || 'linear-gradient(135deg, #6b7280, #4b5563)';
  }

  ngOnDestroy(): void {
    if (this.updateTimeInterval) {
      clearInterval(this.updateTimeInterval);
    }
    this.notificationsService.destroy();
  }
}


