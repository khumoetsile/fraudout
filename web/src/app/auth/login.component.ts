import { Component } from '@angular/core';
import { FormBuilder, Validators, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppConfigService } from '../core/services/app-config.service';
import { NotificationsService } from '../core/services/notifications.service';

@Component({
  template: `
  <div class="login-container">
    <mat-card class="card">
      <mat-card-header class="card-header">
        <mat-card-title>Sign In</mat-card-title>
        <mat-card-subtitle>Access your fraud reporting dashboard</mat-card-subtitle>
      </mat-card-header>

      <mat-card-content class="card-content">
        <form [formGroup]="form" (ngSubmit)="submit()" class="login-form">
          <div class="form-section">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Email Address</mat-label>
              <input
                matInput
                type="email"
                formControlName="email"
                placeholder="your.email@company.com"
                autocomplete="email"
                class="focus-visible">
              <mat-hint *ngIf="form.get('email')?.valid || !form.get('email')?.touched">
                We'll use this to identify your account
              </mat-hint>
              <mat-error *ngIf="form.get('email')?.invalid && form.get('email')?.touched">
                <span *ngIf="form.get('email')?.errors?.['required']">Email address is required</span>
                <span *ngIf="form.get('email')?.errors?.['email']">Please enter a valid email address</span>
              </mat-error>
            </mat-form-field>
          </div>

          <div class="form-section">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Password</mat-label>
              <input
                matInput
                type="password"
                formControlName="password"
                placeholder="Enter your password"
                autocomplete="current-password"
                class="focus-visible">
              <mat-hint *ngIf="form.get('password')?.valid || !form.get('password')?.touched">
                Your secure password
              </mat-hint>
              <mat-error *ngIf="form.get('password')?.invalid && form.get('password')?.touched">
                <span *ngIf="form.get('password')?.errors?.['required']">Password is required</span>
                <span *ngIf="form.get('password')?.errors?.['minlength']">Password must be at least 8 characters</span>
              </mat-error>
            </mat-form-field>
          </div>

          <div class="form-section" *ngIf="loginError">
            <mat-error class="login-error">
              {{ loginError }}
            </mat-error>
          </div>
        </form>
      </mat-card-content>

      <mat-card-actions class="card-actions">
        <button
          mat-raised-button
          color="primary"
          type="submit"
          [disabled]="form.invalid || isSubmitting"
          (click)="submit()"
          class="w-full">
          <span *ngIf="isSubmitting">Signing In...</span>
          <span *ngIf="!isSubmitting">Sign In</span>
        </button>
      </mat-card-actions>
    </mat-card>
  </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: var(--space-md);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .login-form {
      max-width: 400px;
    }

    .login-error {
      padding: var(--space-md);
      border-radius: var(--border-radius);
      background-color: rgba(244, 67, 54, 0.1);
      border: 1px solid rgba(244, 67, 54, 0.3);
    }

    .w-full {
      width: 100%;
    }

    mat-card-title {
      font-size: var(--text-2xl);
      font-weight: 600;
      color: var(--primary-dark);
    }

    mat-card-subtitle {
      color: rgba(0, 0, 0, 0.6);
      margin-top: var(--space-xs);
    }
  `],
  standalone: false
})
export class LoginComponent {
  form: FormGroup;
  isSubmitting = false;
  loginError = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cfg: AppConfigService,
    private router: Router,
    private snackBar: MatSnackBar,
    private notificationsService: NotificationsService
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });
  }

  submit() {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.loginError = '';

    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.post<any>(`${base}/auth/login`, this.form.value).subscribe({
      next: (res) => {
        localStorage.setItem('fraudout_token', res.token);
        localStorage.setItem('fraudout_role', res.user.role);
        localStorage.setItem('fraudout_status', res.user.status);
        localStorage.setItem('fraudout_user_id', res.user.id);

        // Initialize WebSocket connection for notifications
        this.notificationsService.initializeAfterLogin();

        this.snackBar.open('Welcome back!', 'Close', { duration: 3000 });
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isSubmitting = false;
        this.loginError = error.error?.message || 'Invalid credentials. Please try again.';
        this.snackBar.open('Login failed', 'Close', { duration: 5000 });
      }
    });
  }
}


