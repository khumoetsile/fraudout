import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom, timer } from 'rxjs';
import { retry, catchError } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';

export interface RuntimeConfig {
  envName: string;
  apiBaseUrl: string;
  wsUrl: string;
}

export interface NotificationMessage {
  id: number;
  title: string;
  message: string;
  time: string | Date;
  icon: string;
  priority: 'high' | 'medium' | 'low';
  read: boolean;
  actions?: { label: string; action: string }[];
  metadata?: any;
  type?: string;
  payload?: any;
  notificationId?: number;
}

@Injectable()
export class AppConfigService {
  private configSubject = new BehaviorSubject<RuntimeConfig | null>(null);
  config$ = this.configSubject.asObservable();

  get snapshot(): RuntimeConfig | null { return this.configSubject.value; }

  constructor(private http: HttpClient) {}

  async load(): Promise<void> {
    // Use environment-based configuration
    const config: RuntimeConfig = {
      envName: environment.production ? 'production' : 'development',
      apiBaseUrl: environment.apiUrl,
      wsUrl: environment.wsUrl
    };
    this.configSubject.next(config);
    
    // For development, optionally try to load from backend config endpoint
    if (!environment.production) {
      const baseCandidates = [`http://localhost:8080/config`, `${window.location.origin}/config`];
      for (const url of baseCandidates) {
        try {
          const cfg = await firstValueFrom(
            this.http.get<RuntimeConfig>(url).pipe(
              retry(2),
              catchError(() => timer(500).pipe()) // Brief delay before next attempt
            )
          );
          if (cfg && cfg.apiBaseUrl) {
            this.configSubject.next(cfg);
            return;
          }
        } catch {
          // Continue with default config
        }
      }
    }
  }
}


