import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../core/services/app-config.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  template: `
  <div class="comparisons-admin">
    <mat-card class="card">
      <mat-card-header>
        <mat-card-title>Fake vs Real — Add Comparison</mat-card-title>
        <mat-card-subtitle>Upload images or paste URLs</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <form [formGroup]="form" class="form" (ngSubmit)="submit()">
          <div class="row">
            <mat-form-field appearance="outline" class="field">
              <mat-label>Category</mat-label>
              <mat-select formControlName="category">
                <mat-option value="Payslip">Payslip</mat-option>
                <mat-option value="BankDoc">Bank Document</mat-option>
                <mat-option value="ConfirmationLetter">Confirmation Letter</mat-option>
                <mat-option value="Other">Other</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="field">
              <mat-label>Title</mat-label>
              <input matInput formControlName="title" placeholder="Short descriptive title">
            </mat-form-field>
          </div>

          <div class="row">
            <mat-form-field appearance="outline" class="field">
              <mat-label>Notes (optional)</mat-label>
              <textarea matInput rows="3" formControlName="notes" placeholder="Key differences to look for"></textarea>
            </mat-form-field>
          </div>

          <div class="row two">
            <div class="uploader">
              <label>Fake image</label>
              <input type="file" (change)="onFile($event, 'fake')" accept="image/*">
              <mat-form-field appearance="outline" class="url-field">
                <mat-label>or Fake image URL</mat-label>
                <input matInput formControlName="fakeUrl" placeholder="https://...">
              </mat-form-field>
            </div>
            <div class="uploader">
              <label>Original image</label>
              <input type="file" (change)="onFile($event, 'real')" accept="image/*">
              <mat-form-field appearance="outline" class="url-field">
                <mat-label>or Original image URL</mat-label>
                <input matInput formControlName="realUrl" placeholder="https://...">
              </mat-form-field>
            </div>
          </div>

          <div class="actions">
            <button mat-raised-button color="primary" type="submit" [disabled]="submitting">Save</button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>

    <mat-card class="card">
      <mat-card-header>
        <mat-card-title>Existing Comparisons</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <div class="list" *ngIf="items.length > 0; else empty">
          <div class="item" *ngFor="let it of items">
            <div class="title">{{ it.category }} — {{ it.title }}</div>
            <div class="thumbs">
              <img [src]="resolve(it.fakeImagePath)" alt="fake">
              <img [src]="resolve(it.realImagePath)" alt="real">
            </div>
            <button mat-stroked-button color="warn" (click)="remove(it.id)" [disabled]="submitting">Delete</button>
          </div>
        </div>
        <ng-template #empty><div class="muted">No items yet</div></ng-template>
      </mat-card-content>
    </mat-card>
  </div>
  `,
  styles: [`
    .comparisons-admin{display:flex;flex-direction:column;gap:16px;max-width:1000px;margin:0 auto}
    .form .row{display:flex;gap:12px;align-items:flex-start}
    .form .row.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .field{flex:1}
    .uploader{display:flex;flex-direction:column;gap:8px}
    .url-field{width:100%}
    .actions{margin-top:8px}
    .list{display:grid;grid-template-columns:1fr;gap:12px}
    .item{display:flex;align-items:center;justify-content:space-between;border:1px solid #e5e7eb;border-radius:10px;padding:10px;background:#fff}
    .thumbs{display:flex;gap:8px}
    .thumbs img{width:100px;height:70px;object-fit:cover;border-radius:6px;border:1px solid #e5e7eb}
    .title{font-weight:600}
    .muted{color:#6b7280}
  `],
  standalone: false
})
export class ComparisonsAdminComponent {
  form: FormGroup;
  submitting = false;
  items: any[] = [];
  fakeFile: File | null = null;
  realFile: File | null = null;

  constructor(private fb: FormBuilder, private http: HttpClient, private cfg: AppConfigService, private snack: MatSnackBar) {
    this.form = this.fb.group({ category: ['Payslip'], title: [''], notes: [''], fakeUrl: [''], realUrl: [''] });
    this.load();
  }

  resolve(p: string): string {
    if (!p) return '';
    if (p.startsWith('http://') || p.startsWith('https://')) return p;
    const api = this.cfg.snapshot?.apiBaseUrl || '';
    const origin = api.replace(/\/?api\/?$/, '');
    const fullUrl = `${origin}/uploads/${p}`;
    console.log('Admin resolving image:', p, '->', fullUrl);
    return fullUrl;
  }

  onFile(e: Event, which: 'fake'|'real') {
    const f = (e.target as HTMLInputElement).files?.[0] || null;
    if (which === 'fake') this.fakeFile = f; else this.realFile = f;
  }

  submit() {
    const { category, title, notes, fakeUrl, realUrl } = this.form.value;
    if (!category || !title) { this.snack.open('Category and title are required', 'Close', { duration: 3000 }); return; }
    if (!this.fakeFile && !fakeUrl) { this.snack.open('Provide fake image file or URL', 'Close', { duration: 3000 }); return; }
    if (!this.realFile && !realUrl) { this.snack.open('Provide original image file or URL', 'Close', { duration: 3000 }); return; }

    const fd = new FormData();
    fd.append('category', category);
    fd.append('title', title);
    if (notes) fd.append('notes', notes);
    if (this.fakeFile) fd.append('fake', this.fakeFile);
    if (this.realFile) fd.append('real', this.realFile);
    if (fakeUrl) fd.append('fakeUrl', fakeUrl);
    if (realUrl) fd.append('realUrl', realUrl);

    this.submitting = true;
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.post(`${base}/admin/comparisons`, fd).subscribe({
      next: () => {
        this.snack.open('Comparison added', 'Close', { duration: 2000 });
        this.submitting = false;
        this.fakeFile = this.realFile = null; this.form.patchValue({ fakeUrl: '', realUrl: '' });
        this.load();
      },
      error: (err) => {
        this.submitting = false;
        const msg = err?.error?.error || 'Failed to add comparison';
        this.snack.open(msg, 'Close', { duration: 4000 });
      }
    });
  }

  load() {
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.get<any>(`${base}/admin/comparisons`).subscribe(r => this.items = r.items || []);
  }

  remove(id: number) {
    if (!confirm('Delete this comparison?')) return;
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.submitting = true;
    this.http.delete(`${base}/admin/comparisons/${id}`).subscribe({
      next: () => { this.submitting = false; this.load(); },
      error: () => { this.submitting = false; this.snack.open('Failed to delete', 'Close', { duration: 3000 }); }
    });
  }
}


