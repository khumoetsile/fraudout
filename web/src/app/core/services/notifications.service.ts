import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { AppConfigService, NotificationMessage } from './app-config.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isOnline = true;
  private offlineQueue: NotificationMessage[] = [];
  private unreadCountSubject = new BehaviorSubject<number>(0);
  private notificationsSubject = new BehaviorSubject<NotificationMessage[]>([]);

  unreadCount$ = this.unreadCountSubject.asObservable();
  notifications$ = this.notificationsSubject.asObservable();

  private get currentUnreadCount(): number {
    return this.notificationsSubject.value.filter(n => !n.read).length;
  }

  private get currentNotifications(): NotificationMessage[] {
    return this.notificationsSubject.value;
  }

  private updateUnreadCount() {
    this.unreadCountSubject.next(this.currentUnreadCount);
  }

  // Fetch notifications from backend
  fetchNotifications() {
    const now = Date.now();
    
    // Prevent too frequent requests
    if (now - this.lastFetchTime < this.MIN_FETCH_INTERVAL) {
      console.log('Skipping notification fetch - too soon since last fetch');
      return;
    }
    
    const config = this.configService.snapshot;
    if (!config) {
      console.log('Config not available for fetching notifications');
      return;
    }

    const token = localStorage.getItem('fraudout_token');
    if (!token) {
      console.log('No token available for fetching notifications');
      return;
    }

    this.lastFetchTime = now;
    console.log('Fetching notifications from backend...');

    this.http.get<any>(`${config.apiBaseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${token}` }
    }).subscribe({
      next: (response) => {
        console.log('Fetched notifications from backend:', response);
        if (response.notifications && Array.isArray(response.notifications)) {
          const notifications = response.notifications.map((n: any) => {
            // Parse payload if it's a string
            let parsedPayload = n.payload;
            if (typeof n.payload === 'string') {
              try {
                parsedPayload = JSON.parse(n.payload);
              } catch (error) {
                console.error('Failed to parse notification payload:', error);
                parsedPayload = {};
              }
            }
            
            console.log('Processing notification from backend:', {
              type: n.type,
              originalPayload: n.payload,
              parsedPayload: parsedPayload,
              idNumber: parsedPayload?.idNumber,
              flagId: parsedPayload?.flagId
            });
            
            return {
              id: n.userNotificationId, // Use userNotificationId for marking as read
              notificationId: n.id, // Keep original notification ID for reference
              title: this.getNotificationTitle(n.type),
              message: parsedPayload?.message || 'New notification',
              time: new Date(n.createdAt),
              read: n.isRead === 1,
              icon: this.getNotificationIcon(n.type),
              priority: this.getNotificationPriority(n.type),
              type: n.type,
              payload: parsedPayload
            };
          });
          
          this.notificationsSubject.next(notifications);
          this.updateUnreadCount();
        }
      },
      error: (error) => {
        console.error('Error fetching notifications:', error);
      }
    });
  }

  private getNotificationTitle(type: string): string {
    switch (type) {
      case 'FLAG_APPROVED': return 'Flag Approved';
      case 'FLAG_REJECTED': return 'Flag Rejected';
      case 'NEW_FRAUD_ALERT': return 'New Fraud Alert';
      default: return 'Notification';
    }
  }

  private getNotificationIcon(type: string): string {
    switch (type) {
      case 'FLAG_APPROVED': return 'check_circle';
      case 'FLAG_REJECTED': return 'cancel';
      case 'NEW_FRAUD_ALERT': return 'warning';
      default: return 'notifications';
    }
  }

  private getNotificationPriority(type: string): 'low' | 'medium' | 'high' {
    switch (type) {
      case 'FLAG_APPROVED': return 'high';
      case 'FLAG_REJECTED': return 'medium';
      case 'NEW_FRAUD_ALERT': return 'high';
      default: return 'medium';
    }
  }

  constructor(
    private configService: AppConfigService,
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {
    this.setupOnlineDetection();
    this.loadPersistedNotifications();
    
    // Wait for config to be loaded before initializing WebSocket
    this.configService.config$.subscribe(config => {
      if (config) {
        // Check if user is logged in and initialize WebSocket
        this.checkAndInitializeWebSocket();
      }
    });

    // Periodically check if WebSocket should be connected (less frequently)
    setInterval(() => {
      this.checkAndInitializeWebSocket();
    }, 30000); // Check every 30 seconds instead of 5
  }

  private initializeWebSocket() {
    const config = this.configService.snapshot;
    if (!config) {
      console.log('Config not available, retrying WebSocket initialization...');
      setTimeout(() => this.initializeWebSocket(), 1000);
      return;
    }

    try {
      // Get user ID from localStorage for debugging
      const userId = localStorage.getItem('fraudout_user_id');
      const token = localStorage.getItem('fraudout_token');
      
      // Only connect if user is logged in
      if (!userId || !token) {
        console.log('User not logged in, skipping WebSocket connection');
        return;
      }
      
      // TEMPORARY: Disable WebSocket due to connection issues
      console.log('WebSocket temporarily disabled due to connection issues. Using HTTP polling instead.');
      this.startHttpPolling();
      return;
    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
      this.scheduleReconnect();
    }
  }

  private handleWebSocketMessage(data: any) {
    switch (data.type) {
      case 'NOTIFICATION':
        this.addNotification(data.notification);
        break;

      case 'FLAG_APPROVED':
        this.addNotification({
          id: Date.now(),
          title: 'Flag Approved',
          message: data.message || 'Your flag has been approved',
          time: new Date().toISOString(),
          icon: 'check_circle',
          priority: 'high',
          read: false,
          metadata: {
            flagId: data.flagId,
            idNumber: data.idNumber,
            fullName: data.fullName
          }
        });
        break;

      case 'FLAG_REJECTED':
        this.addNotification({
          id: Date.now(),
          title: 'Flag Rejected',
          message: data.message || 'Your flag has been rejected',
          time: new Date().toISOString(),
          icon: 'cancel',
          priority: 'medium',
          read: false,
          metadata: {
            flagId: data.flagId,
            idNumber: data.idNumber,
            fullName: data.fullName,
            reason: data.reason
          }
        });
        break;

      case 'NEW_FRAUD_ALERT':
        this.addNotification({
          id: Date.now(),
          title: 'New Fraud Alert',
          message: data.message || 'A new fraud case has been reported and approved',
          time: new Date().toISOString(),
          icon: 'warning',
          priority: 'high',
          read: false,
          metadata: {
            flagId: data.flagId,
            idNumber: data.idNumber,
            fullName: data.fullName,
            isSubmitter: data.isSubmitter
          }
        });
        break;

      case 'NOTIFICATION_READ':
        this.markAsRead(data.notificationId);
        break;

      case 'NOTIFICATIONS_MARKED_READ':
        this.markAllAsRead();
        break;

      case 'USER_ONLINE':
        this.syncUnreadCount();
        break;

      default:
        console.log('Unknown WebSocket message type:', data.type);
    }
  }

  private handleWebSocketClose() {
    if (this.isOnline) {
      this.scheduleReconnect();
    }
  }

  private handleWebSocketError() {
    if (this.ws) {
      this.ws.close();
    }
    this.scheduleReconnect();
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.snackBar.open('Connection lost. Notifications may be delayed.', 'Retry', {
        duration: 10000
      }).onAction().subscribe(() => {
        this.reconnectAttempts = 0;
        this.initializeWebSocket();
      });
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      if (this.isOnline) {
        this.initializeWebSocket();
      }
    }, delay);
  }

  private setupOnlineDetection() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      console.log('Connection restored');
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        this.initializeWebSocket();
      }
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      console.log('Connection lost');
    });
  }

  private flushOfflineQueue() {
    while (this.offlineQueue.length > 0 && this.ws?.readyState === WebSocket.OPEN) {
      const notification = this.offlineQueue.shift();
      if (notification) {
        this.sendWebSocketMessage({
          type: 'NOTIFICATION_CREATE',
          notification
        });
      }
    }
  }

  private sendWebSocketMessage(message: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Queue for when connection is restored
      this.offlineQueue.push(message.notification);
    }
  }

  private syncUnreadCount() {
    // Send current unread count to server for cross-tab sync
    this.sendWebSocketMessage({
      type: 'SYNC_UNREAD_COUNT',
      count: this.currentUnreadCount
    });
  }

  addNotification(notification: NotificationMessage) {
    // Add timestamp if not provided
    if (!notification.time) {
      notification.time = this.formatTimeAgo(new Date());
    }

    const notifications = this.currentNotifications;
    notifications.unshift(notification);

    // Keep only the latest 50 notifications
    if (notifications.length > 50) {
      notifications.splice(50);
    }

    this.notificationsSubject.next([...notifications]);
    this.unreadCountSubject.next(this.currentUnreadCount);

    // Show toast for high priority notifications
    if (notification.priority === 'high') {
      this.snackBar.open(notification.message, 'View', {
        duration: 8000,
        panelClass: ['high-priority-snackbar']
      });
    }

    // Persist to localStorage
    this.persistNotifications();
  }

  markAsRead(notificationId: number) {
    const notifications = this.currentNotifications;
    const notification = notifications.find(n => n.id === notificationId);

    if (notification && !notification.read) {
      notification.read = true;
      this.notificationsSubject.next([...notifications]);
      this.unreadCountSubject.next(this.currentUnreadCount);

      // Sync with server via HTTP API
      this.markAsReadOnServer(notificationId);

      // Persist to localStorage
      this.persistNotifications();
    }
  }

  private markAsReadOnServer(userNotificationId: number) {
    const config = this.configService.snapshot;
    const token = localStorage.getItem('fraudout_token');
    
    if (!config || !token) {
      console.log('Config or token not available for marking notification as read');
      return;
    }

    this.http.post(`${config.apiBaseUrl}/notifications/${userNotificationId}/read`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    }).subscribe({
      next: () => {
        console.log('Notification marked as read on server');
      },
      error: (error) => {
        console.error('Error marking notification as read:', error);
      }
    });
  }

  markAllAsRead() {
    const notifications = this.currentNotifications;
    let hasChanges = false;

    notifications.forEach(notification => {
      if (!notification.read) {
        notification.read = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      this.notificationsSubject.next([...notifications]);
      this.unreadCountSubject.next(0);

      // Sync with server
      this.sendWebSocketMessage({
        type: 'MARK_ALL_READ'
      });

      // Persist to localStorage
      this.persistNotifications();
    }
  }

  dismiss(notificationId: number) {
    const notifications = this.currentNotifications.filter(n => n.id !== notificationId);
    this.notificationsSubject.next(notifications);
    this.unreadCountSubject.next(this.currentUnreadCount);

    // Sync with server
    this.sendWebSocketMessage({
      type: 'NOTIFICATION_DISMISS',
      notificationId
    });

    // Persist to localStorage
    this.persistNotifications();
  }

  clearAll() {
    this.notificationsSubject.next([]);
    this.unreadCountSubject.next(0);

    // Sync with server
    this.sendWebSocketMessage({
      type: 'CLEAR_ALL_NOTIFICATIONS'
    });

    // Clear localStorage
    localStorage.removeItem('fraudout_notifications');
  }

  private persistNotifications() {
    try {
      localStorage.setItem('fraudout_notifications', JSON.stringify(this.currentNotifications));
    } catch (error) {
      console.error('Failed to persist notifications:', error);
    }
  }

  private loadPersistedNotifications() {
    try {
      const stored = localStorage.getItem('fraudout_notifications');
      if (stored) {
        const notifications = JSON.parse(stored);
        this.notificationsSubject.next(notifications);
        this.unreadCountSubject.next(this.currentUnreadCount);
      }
    } catch (error) {
      console.error('Failed to load persisted notifications:', error);
    }
  }

  private formatTimeAgo(date: Date): string {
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

  // Public API methods
  getNotifications(): NotificationMessage[] {
    return this.currentNotifications;
  }

  getUnreadCount(): number {
    return this.currentUnreadCount;
  }

  // Check if user is logged in and initialize WebSocket if needed
  private checkAndInitializeWebSocket() {
    const userId = localStorage.getItem('fraudout_user_id');
    const token = localStorage.getItem('fraudout_token');
    
    if (userId && token) {
      // Only initialize if not already connected or polling
      if (!this.ws && !this.isPolling) {
        console.log('User is logged in, initializing WebSocket...');
        this.initializeWebSocket();
      } else {
        console.log('WebSocket or polling already active, skipping initialization');
      }
    } else {
      console.log('User not logged in, cleaning up connections...');
      // Clean up existing connections
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.stopHttpPolling();
    }
  }

  // Manually initialize WebSocket connection (call after login)
  initializeAfterLogin() {
    console.log('Initializing WebSocket after login...');
    
    // Clean up any existing connections first
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.stopHttpPolling();
    
    // Initialize fresh connection
    this.checkAndInitializeWebSocket();
    this.fetchNotifications();
  }

  // Clear all local notifications
  clearLocalNotifications() {
    this.notificationsSubject.next([]);
    this.unreadCountSubject.next(0);
    localStorage.removeItem('fraudout_notifications');
    console.log('Local notifications cleared');
  }

  // HTTP Polling as fallback when WebSocket fails
  private pollingInterval: any;
  private isPolling = false;
  private lastFetchTime = 0;
  private readonly POLLING_INTERVAL = 30000; // 30 seconds
  private readonly MIN_FETCH_INTERVAL = 5000; // Minimum 5 seconds between fetches
  
  private startHttpPolling() {
    if (this.isPolling) {
      console.log('HTTP polling already active, skipping...');
      return;
    }
    
    console.log('Starting HTTP polling for notifications...');
    this.isPolling = true;
    
    // Fetch notifications immediately
    this.fetchNotifications();
    
    // Set up polling every 30 seconds
    this.pollingInterval = setInterval(() => {
      this.fetchNotifications();
    }, this.POLLING_INTERVAL);
  }
  
  private stopHttpPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      this.isPolling = false;
      console.log('HTTP polling stopped');
    }
  }

  // Cleanup
  destroy() {
    if (this.ws) {
      this.ws.close();
    }
    this.stopHttpPolling();
  }
}
