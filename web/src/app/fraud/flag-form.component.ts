import { Component, OnInit, Inject } from '@angular/core';
import { FormBuilder, Validators, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AppConfigService } from '../core/services/app-config.service';

interface FileUpload {
  file: File;
  progress: number;
  error?: string;
}

@Component({
  template: `
  <div class="flag-container">
    <mat-card class="card">
      <mat-card-header class="card-header">
        <mat-card-title>Report Fraudster</mat-card-title>
        <mat-card-subtitle>Submit evidence of fraudulent activity</mat-card-subtitle>
      </mat-card-header>

      <mat-card-content class="card-content">
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flag-form">
          <div class="form-section">
            <h3 class="section-title">Fraudster Information</h3>

            <div class="grid">
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>ID Number</mat-label>
                <input
                  matInput
                  formControlName="idNumber"
                  placeholder="Enter ID number (required)"
                  class="focus-visible">
                <mat-hint>National ID, passport, or other official identification number</mat-hint>
                <mat-error *ngIf="form.get('idNumber')?.invalid && form.get('idNumber')?.touched">
                  <span *ngIf="form.get('idNumber')?.errors?.['required']">ID number is required</span>
                  <span *ngIf="form.get('idNumber')?.errors?.['pattern']">Please enter a valid ID format</span>
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="form-field">
                <mat-label>Full Name</mat-label>
                <input
                  matInput
                  formControlName="fullName"
                  placeholder="Full legal name (optional)"
                  class="focus-visible">
                <mat-hint>Name as it appears on official documents</mat-hint>
                <mat-error *ngIf="form.get('fullName')?.invalid && form.get('fullName')?.touched">
                  <span *ngIf="form.get('fullName')?.errors?.['minlength']">Name must be at least 2 characters</span>
                </mat-error>
              </mat-form-field>
            </div>
          </div>

          <div class="form-section">
            <h3 class="section-title">Incident Details</h3>

            <mat-form-field appearance="outline" class="w-full form-field">
              <mat-label>Reason for Flagging</mat-label>
              <textarea
                matInput
                formControlName="reason"
                placeholder="Describe the fraudulent activity, suspicious behavior, or evidence you have..."
                rows="4"
                class="focus-visible"
                maxlength="1000"></textarea>
              <mat-hint align="end">{{ form.get('reason')?.value?.length || 0 }}/1000 characters</mat-hint>
              <mat-error *ngIf="form.get('reason')?.invalid && form.get('reason')?.touched">
                <span *ngIf="form.get('reason')?.errors?.['required']">Please provide details about the incident</span>
                <span *ngIf="form.get('reason')?.errors?.['minlength']">Please provide more detailed information (minimum 10 characters)</span>
              </mat-error>
            </mat-form-field>
          </div>

          <div class="form-section">
            <h3 class="section-title">Supporting Evidence</h3>

            <!-- File Upload Area -->
            <div
              class="upload-area"
              [class.dragover]="isDragOver"
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onDrop($event)"
              (click)="fileInput.click()">

              <input
                #fileInput
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                (change)="onFilesSelected($event)"
                style="display: none">

              <mat-icon class="upload-icon">cloud_upload</mat-icon>
              <h4>Drop files here or click to browse</h4>
              <p>Upload up to 5 files (PDF, JPG, PNG) • Max 10MB each</p>
            </div>

            <!-- File List -->
            <div class="file-list" *ngIf="uploads.length > 0">
              <div
                class="file-chip"
                *ngFor="let upload of uploads; let i = index"
                [class.error]="!!upload.error">

                <mat-icon class="file-icon">
                  {{ getFileIcon(upload.file.type) }}
                </mat-icon>

                <div class="file-info">
                  <span class="file-name">{{ upload.file.name }}</span>
                  <span class="file-size">({{ formatFileSize(upload.file.size) }})</span>
                </div>

                <div class="file-progress" *ngIf="upload.progress < 100">
                  <mat-progress-bar
                    mode="determinate"
                    [value]="upload.progress">
                  </mat-progress-bar>
                </div>

                <button
                  mat-icon-button
                  (click)="removeFile(i)"
                  [disabled]="isSubmitting"
                  class="remove-btn">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
            </div>

            <mat-error *ngIf="fileError" class="file-error">
              {{ fileError }}
            </mat-error>
          </div>
        </form>
      </mat-card-content>

      <mat-card-actions class="card-actions">
        <button
          mat-stroked-button
          type="button"
          [disabled]="isSubmitting"
          (click)="onPreview()">
          Preview
        </button>
        <button
          mat-raised-button
          color="warn"
          type="submit"
          [disabled]="form.invalid || uploads.length === 0 || isSubmitting"
          (click)="onSubmit()"
          class="submit-btn">
          <span *ngIf="isSubmitting">Submitting Report...</span>
          <span *ngIf="!isSubmitting">Submit Report</span>
        </button>
      </mat-card-actions>
    </mat-card>
  </div>
  `,
  styles: [`
    .flag-container {
      min-height: 100vh;
      padding: var(--space-md);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .flag-form {
      max-width: 800px;
    }

    .section-title {
      font-size: var(--text-lg);
      font-weight: 600;
      color: var(--primary-dark);
      margin-bottom: var(--space-lg);
      border-bottom: 2px solid var(--primary-light);
      padding-bottom: var(--space-xs);
    }

    .upload-area {
      border: 2px dashed rgba(0, 0, 0, 0.2);
      border-radius: var(--border-radius);
      padding: var(--space-2xl);
      text-align: center;
      cursor: pointer;
      transition: all 0.3s ease;
      background: rgba(255, 255, 255, 0.5);
    }

    .upload-area:hover, .upload-area.dragover {
      border-color: var(--primary);
      background: rgba(25, 118, 210, 0.05);
    }

    .upload-icon {
      font-size: 3rem;
      color: var(--primary);
      margin-bottom: var(--space-md);
    }

    .file-list {
      margin-top: var(--space-lg);
    }

    .file-chip {
      display: flex;
      align-items: center;
      padding: var(--space-md);
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: var(--border-radius);
      margin-bottom: var(--space-sm);
      background: rgba(255, 255, 255, 0.8);
      transition: all 0.3s ease;
    }

    .file-chip.error {
      border-color: var(--warn);
      background: rgba(244, 67, 54, 0.1);
    }

    .file-icon {
      margin-right: var(--space-md);
      color: var(--primary);
    }

    .file-info {
      flex: 1;
    }

    .file-name {
      display: block;
      font-weight: 500;
    }

    .file-size {
      color: rgba(0, 0, 0, 0.6);
      font-size: var(--text-sm);
    }

    .file-progress {
      width: 100px;
      margin: 0 var(--space-md);
    }

    .remove-btn {
      color: var(--warn);
    }

    .file-error {
      margin-top: var(--space-md);
      color: var(--warn);
    }

    .submit-btn {
      min-width: 140px;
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
      .upload-area {
        padding: var(--space-lg);
      }

      .file-chip {
        flex-direction: column;
        align-items: flex-start;
      }

      .file-progress {
        width: 100%;
        margin: var(--space-sm) 0;
      }
    }
  `],
  standalone: false
})
export class FlagFormComponent implements OnInit {
  form: FormGroup;
  uploads: FileUpload[] = [];
  isSubmitting = false;
  isDragOver = false;
  fileError = '';

  readonly maxFiles = 5;
  readonly maxFileSize = 10 * 1024 * 1024; // 10MB
  readonly allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.form = this.fb.group({
      idNumber: ['', [Validators.required, Validators.pattern(/^[A-Z0-9\-]+$/i)]],
      fullName: ['', [Validators.minLength(2)]],
      reason: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit() {
    // Auto-focus first field
    setTimeout(() => {
      const idInput = document.querySelector('input[formControlName="idNumber"]') as HTMLInputElement;
      if (idInput) {
        idInput.focus();
      }
    });
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files) {
      this.processFiles(Array.from(files) as File[]);
    }
  }

  onFilesSelected(event: any) {
    const files = Array.from(event.target.files) as File[];
    this.processFiles(files);
  }

  private processFiles(files: File[]) {
    this.fileError = '';

    // Check total file limit
    if (this.uploads.length + files.length > this.maxFiles) {
      this.fileError = `Maximum ${this.maxFiles} files allowed`;
      return;
    }

    files.forEach(file => {
      const error = this.validateFile(file);
      if (error) {
        this.uploads.push({ file, progress: 0, error });
      } else {
        this.uploads.push({ file, progress: 0 });
      }
    });
  }

  private validateFile(file: File): string | null {
    if (!this.allowedTypes.includes(file.type)) {
      return 'File type not supported. Please upload PDF, JPG, or PNG files.';
    }
    if (file.size > this.maxFileSize) {
      return 'File too large. Maximum size is 10MB.';
    }
    return null;
  }

  removeFile(index: number) {
    this.uploads.splice(index, 1);
    this.fileError = '';
  }

  getFileIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType === 'application/pdf') return 'picture_as_pdf';
    return 'insert_drive_file';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  onPreview() {
    // Show preview dialog with form summary
    const dialogRef = this.dialog.open(FlagPreviewDialog, {
      data: {
        form: this.form.value,
        uploads: this.uploads
      },
      width: '600px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.onSubmit();
      }
    });
  }

  onSubmit() {
    if (this.form.invalid || this.uploads.length === 0 || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;

    const base = this.cfg.snapshot!.apiBaseUrl;
    const formData = new FormData();

    // Map form fields to backend expected field names
    const formValue = this.form.value;
    if (formValue.idNumber) {
      formData.append('fraudster_id_number', formValue.idNumber);
    }
    if (formValue.fullName) {
      formData.append('fraudster_name', formValue.fullName);
    }
    if (formValue.reason) {
      formData.append('reason', formValue.reason);
    }
    

    this.uploads.forEach(upload => {
      formData.append('files', upload.file);
    });

    this.http.post(`${base}/flags`, formData).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.snackBar.open('Fraud report submitted successfully!', 'Close', { duration: 5000 });
        this.form.reset();
        this.uploads = [];
      },
      error: (error) => {
        this.isSubmitting = false;
        const message = error.error?.message || 'Failed to submit report. Please try again.';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }
}

@Component({
  template: `
  <div class="preview-dialog">
    <h2 mat-dialog-title>Report Preview</h2>
    <mat-dialog-content>
      <div class="preview-section">
        <h3>Fraudster Information</h3>
        <p><strong>ID Number:</strong> {{ data.form.idNumber }}</p>
        <p><strong>Full Name:</strong> {{ data.form.fullName || 'Not provided' }}</p>
      </div>

      <div class="preview-section">
        <h3>Incident Details</h3>
        <p>{{ data.form.reason }}</p>
      </div>

      <div class="preview-section">
        <h3>Supporting Evidence ({{ data.uploads.length }} files)</h3>
        <ul>
          <li *ngFor="let upload of data.uploads">
            {{ upload.file.name }} ({{ formatFileSize(upload.file.size) }})
          </li>
        </ul>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="warn" [mat-dialog-close]="true">Submit Report</button>
    </mat-dialog-actions>
  </div>
  `,
  styles: [`
    .preview-dialog {
      min-width: 500px;
    }

    .preview-section {
      margin-bottom: var(--space-lg);
      padding: var(--space-md);
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: var(--border-radius);
    }

    .preview-section h3 {
      margin-top: 0;
      color: var(--primary-dark);
    }
  `],
  standalone: false
})
export class FlagPreviewDialog {
  constructor(public dialogRef: MatDialogRef<FlagPreviewDialog>, @Inject(MAT_DIALOG_DATA) public data: any) {}

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}


