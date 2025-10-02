import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators, FormGroup, AbstractControl } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AppConfigService } from '../core/services/app-config.service';

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
}

@Component({
  template: `
  <div class="register-container">
  <mat-card class="card">
      <mat-card-header class="card-header">
        <mat-card-title>Create Account</mat-card-title>
        <mat-card-subtitle>Join our fraud reporting platform</mat-card-subtitle>
      </mat-card-header>

      <mat-card-content class="card-content">
        <mat-horizontal-stepper [linear]="true" #stepper class="register-stepper">
          <!-- Personal Information Step -->
          <mat-step [stepControl]="personal" [completed]="personal.valid && personal.touched">
        <form [formGroup]="personal">
              <ng-template matStepLabel>Personal Information</ng-template>

              <div class="form-section">
          <div class="grid">
                  <mat-form-field appearance="outline" class="form-field">
                    <mat-label>First Name</mat-label>
                    <input
                      matInput
                      formControlName="firstName"
                      placeholder="Enter your first name"
                      autocomplete="given-name"
                      class="focus-visible">
                    <mat-hint>First name as it appears on official documents</mat-hint>
                    <mat-error *ngIf="personal.get('firstName')?.invalid && personal.get('firstName')?.touched">
                      <span *ngIf="personal.get('firstName')?.errors?.['required']">First name is required</span>
                      <span *ngIf="personal.get('firstName')?.errors?.['minlength']">First name must be at least 2 characters</span>
                    </mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="form-field">
                    <mat-label>Last Name</mat-label>
                    <input
                      matInput
                      formControlName="lastName"
                      placeholder="Enter your last name"
                      autocomplete="family-name"
                      class="focus-visible">
                    <mat-hint>Last name as it appears on official documents</mat-hint>
                    <mat-error *ngIf="personal.get('lastName')?.invalid && personal.get('lastName')?.touched">
                      <span *ngIf="personal.get('lastName')?.errors?.['required']">Last name is required</span>
                      <span *ngIf="personal.get('lastName')?.errors?.['minlength']">Last name must be at least 2 characters</span>
                    </mat-error>
                  </mat-form-field>
                </div>
              </div>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Email Address</mat-label>
                  <input
                    matInput
                    type="email"
                    formControlName="email"
                    placeholder="your.email@company.com"
                    autocomplete="email"
                    class="focus-visible">
                  <mat-hint>This will be your login username</mat-hint>
                  <mat-error *ngIf="personal.get('email')?.invalid && personal.get('email')?.touched">
                    <span *ngIf="personal.get('email')?.errors?.['required']">Email address is required</span>
                    <span *ngIf="personal.get('email')?.errors?.['email']">Please enter a valid email address</span>
                  </mat-error>
                </mat-form-field>
              </div>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Password</mat-label>
                  <input
                    matInput
                    type="password"
                    formControlName="password"
                    placeholder="Create a strong password"
                    autocomplete="new-password"
                    class="focus-visible"
                    (input)="updatePasswordStrength()">
                  <mat-hint>Password must be at least 8 characters</mat-hint>
                  <mat-error *ngIf="personal.get('password')?.invalid && personal.get('password')?.touched">
                    <span *ngIf="personal.get('password')?.errors?.['required']">Password is required</span>
                    <span *ngIf="personal.get('password')?.errors?.['minlength']">Password must be at least 8 characters</span>
                    <span *ngIf="personal.get('password')?.errors?.['pattern']">Password must include uppercase, lowercase, and number</span>
                  </mat-error>
                </mat-form-field>

                <!-- Password Strength Indicator -->
                <div class="password-strength" *ngIf="personal.get('password')?.value">
                  <div class="strength-bar">
                    <div
                      class="strength-fill"
                      [style.width.%]="passwordStrength.score"
                      [style.background-color]="passwordStrength.color">
                    </div>
                  </div>
                  <span class="strength-label" [style.color]="passwordStrength.color">
                    {{ passwordStrength.label }}
                  </span>
                </div>
          </div>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Confirm Password</mat-label>
                  <input
                    matInput
                    type="password"
                    formControlName="confirmPassword"
                    placeholder="Confirm your password"
                    autocomplete="new-password"
                    class="focus-visible">
                  <mat-hint>Re-enter your password to confirm</mat-hint>
                  <mat-error *ngIf="personal.get('confirmPassword')?.invalid && personal.get('confirmPassword')?.touched">
                    <span *ngIf="personal.get('confirmPassword')?.errors?.['required']">Please confirm your password</span>
                  </mat-error>
                  <mat-error *ngIf="personal.errors?.['passwordMismatch'] && personal.get('confirmPassword')?.touched">
                    Passwords do not match
                  </mat-error>
                </mat-form-field>
          </div>
        </form>

            <div class="step-actions">
              <button
                mat-raised-button
                color="primary"
                matStepperNext
                [disabled]="personal.invalid"
                class="step-next-btn">
                Continue
              </button>
            </div>
      </mat-step>

          <!-- Company Details Step -->
          <mat-step [stepControl]="company" [completed]="company.valid && company.touched">
        <form [formGroup]="company">
          <ng-template matStepLabel>Company Details</ng-template>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Company Name</mat-label>
                  <input
                    matInput
                    formControlName="company"
                    placeholder="Enter your company name"
                    autocomplete="organization"
                    class="focus-visible">
                  <mat-hint>Official company name for verification</mat-hint>
                  <mat-error *ngIf="company.get('company')?.invalid && company.get('company')?.touched">
                    <span *ngIf="company.get('company')?.errors?.['required']">Company name is required</span>
                    <span *ngIf="company.get('company')?.errors?.['minlength']">Company name must be at least 2 characters</span>
                  </mat-error>
                </mat-form-field>
              </div>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Location</mat-label>
                  <input
                    matInput
                    formControlName="location"
                    placeholder="City, Country"
                    autocomplete="address-level2"
                    class="focus-visible">
                  <mat-hint>Your primary work location</mat-hint>
                  <mat-error *ngIf="company.get('location')?.invalid && company.get('location')?.touched">
                    <span *ngIf="company.get('location')?.errors?.['required']">Location is required</span>
                    <span *ngIf="company.get('location')?.errors?.['minlength']">Location must be at least 2 characters</span>
                  </mat-error>
                </mat-form-field>
              </div>

              <div class="form-section">
                <mat-form-field appearance="outline" class="w-full form-field">
                  <mat-label>Phone Number</mat-label>
                  <input
                    matInput
                    type="tel"
                    formControlName="phone"
                    placeholder="+1 (555) 123-4567"
                    autocomplete="tel"
                    class="focus-visible">
                  <mat-hint>Optional: For account recovery and notifications</mat-hint>
                  <mat-error *ngIf="company.get('phone')?.invalid && company.get('phone')?.touched">
                    <span *ngIf="company.get('phone')?.errors?.['pattern']">Please enter a valid phone number</span>
                  </mat-error>
                </mat-form-field>
          </div>
        </form>

            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>Back</button>
              <button
                mat-raised-button
                color="primary"
                [disabled]="company.invalid || isSubmitting"
                (click)="submit()"
                class="step-submit-btn">
                <span *ngIf="isSubmitting">Creating Account...</span>
                <span *ngIf="!isSubmitting">Create Account</span>
              </button>
            </div>
      </mat-step>

          <!-- Success Step -->
      <mat-step>
            <ng-template matStepLabel>Complete</ng-template>

            <div class="success-content">
              <mat-icon class="success-icon">check_circle</mat-icon>
              <h2>Account Created Successfully!</h2>
              <p>Your account is pending admin approval. You'll receive an email notification once approved.</p>
              <div class="success-actions">
                <button mat-raised-button color="primary" (click)="stepper.reset()">Start Over</button>
                <button mat-stroked-button routerLink="/auth/login">Sign In</button>
              </div>
            </div>
      </mat-step>
    </mat-horizontal-stepper>
      </mat-card-content>
  </mat-card>
  </div>
  `,
  styles: [`
    .register-container {
      min-height: 100vh;
      padding: var(--space-md);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .register-stepper {
      background: transparent;
    }

    .step-actions {
      display: flex;
      justify-content: space-between;
      margin-top: var(--space-xl);
      padding-top: var(--space-lg);
      border-top: 1px solid rgba(0, 0, 0, 0.1);
    }

    .step-next-btn, .step-submit-btn {
      min-width: 120px;
    }

    .password-strength {
      margin-top: var(--space-sm);
    }

    .strength-bar {
      width: 100%;
      height: 4px;
      background-color: rgba(0, 0, 0, 0.1);
      border-radius: 2px;
      margin-bottom: var(--space-xs);
    }

    .strength-fill {
      height: 100%;
      border-radius: 2px;
      transition: all 0.3s ease;
    }

    .strength-label {
      font-size: var(--text-sm);
      font-weight: 500;
    }

    .success-content {
      text-align: center;
      padding: var(--space-2xl) var(--space-lg);
    }

    .success-icon {
      font-size: 4rem;
      color: var(--success);
      margin-bottom: var(--space-lg);
    }

    .success-actions {
      display: flex;
      gap: var(--space-md);
      justify-content: center;
      margin-top: var(--space-xl);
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

    .w-full {
      width: 100%;
    }

    @media (max-width: 768px) {
      .step-actions {
        flex-direction: column;
        gap: var(--space-md);
      }

      .success-actions {
        flex-direction: column;
        align-items: center;
      }
    }
  `],
  standalone: false
})
export class RegisterComponent implements OnInit {
  personal: FormGroup;
  company: FormGroup;
  isSubmitting = false;
  passwordStrength: PasswordStrength = { score: 0, label: 'Very Weak', color: '#f44336' };

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {
    this.personal = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      ]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });

    this.company = this.fb.group({
      company: ['', [Validators.required, Validators.minLength(2)]],
      location: ['', [Validators.required, Validators.minLength(2)]],
      phone: ['', [Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]]
    });
  }

  ngOnInit() {
    // Auto-focus first field
    setTimeout(() => {
      const firstNameInput = document.querySelector('input[formControlName="firstName"]') as HTMLInputElement;
      if (firstNameInput) {
        firstNameInput.focus();
      }
    });
  }

  passwordMatchValidator(control: AbstractControl) {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (password?.value !== confirmPassword?.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  updatePasswordStrength() {
    const password = this.personal.get('password')?.value || '';
    const strength = this.calculatePasswordStrength(password);
    this.passwordStrength = strength;
  }

  private calculatePasswordStrength(password: string): PasswordStrength {
    let score = 0;

    if (password.length >= 8) score += 25;
    if (password.length >= 12) score += 25;
    if (/[a-z]/.test(password)) score += 25;
    if (/[A-Z]/.test(password)) score += 25;
    if (/\d/.test(password)) score += 25;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 25;

    if (score < 25) return { score, label: 'Very Weak', color: '#f44336' };
    if (score < 50) return { score, label: 'Weak', color: '#ff9800' };
    if (score < 75) return { score, label: 'Good', color: '#ffc107' };
    if (score < 100) return { score, label: 'Strong', color: '#8bc34a' };
    return { score, label: 'Very Strong', color: '#4caf50' };
  }

  submit() {
    if (this.company.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const payload = { ...this.personal.value, ...this.company.value };
    // Remove confirmPassword from payload
    delete payload.confirmPassword;

    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.post(`${base}/auth/register`, payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.snackBar.open('Account created successfully! Awaiting admin approval.', 'Close', { duration: 5000 });
      },
      error: (error) => {
        this.isSubmitting = false;
        const message = error.error?.message || 'Registration failed. Please try again.';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }
}


