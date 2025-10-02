import { Component, OnInit, AfterViewInit, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../core/services/app-config.service';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  template: `
  <div class="search-page">
    <mat-card class="search-hero card">
      <div class="hero-header">
        <div class="hero-title">
          <mat-icon class="hero-icon">search</mat-icon>
          <div>
            <h1>Search Fraudsters</h1>
            <p class="subtitle">Find fraudsters by ID number. Use exact or starts-with matching.</p>
          </div>
        </div>
        <div class="hero-controls">
          <mat-button-toggle-group [(ngModel)]="matchMode" aria-label="Match mode" class="mode-toggle">
            <mat-button-toggle value="startsWith">Starts with</mat-button-toggle>
            <mat-button-toggle value="exact">Exact</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="search()" class="hero-form">
        <mat-form-field appearance="outline" class="query-field">
          <mat-label>ID Number</mat-label>
          <input matInput formControlName="idNumber" autocomplete="off" placeholder="e.g. 1234567890">
          <mat-hint>Press Enter to search • Debounced while typing</mat-hint>
        </mat-form-field>
        <button mat-raised-button color="primary" class="search-btn" [disabled]="loading">
          <mat-icon>search</mat-icon>
          Search
        </button>
      </form>
    </mat-card>

    <mat-card class="results-card card">
      <mat-card-header>
        <mat-card-title>Results</mat-card-title>
        <mat-card-subtitle *ngIf="!loading && searched">{{ total }} match(es)</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <!-- Loading skeleton -->
        <div class="skeleton" *ngIf="loading">
          <div class="skeleton-row" *ngFor="let i of [1,2,3,4,5]"></div>
        </div>

        <!-- Empty state -->
        <div class="empty" *ngIf="!loading && rows.length === 0 && searched">
          <mat-icon class="empty-icon">search_off</mat-icon>
          <h3>No fraudsters found</h3>
          <p>Try a different ID or switch matching mode.</p>
          <div class="empty-actions">
            <button mat-stroked-button color="primary" (click)="clear()">
              <mat-icon>refresh</mat-icon>
              Reset
            </button>
            <button mat-raised-button color="accent" routerLink="/fraud/flag">
              <mat-icon>flag</mat-icon>
              Report a Fraudster
            </button>
          </div>
        </div>

        <!-- Results table -->
        <app-professional-table
          *ngIf="!loading && rows.length > 0"
          [dataSource]="rows"
          [displayedColumns]="columns"
          [loading]="false"
          [selectable]="false"
          [showPagination]="true"
          [pageSize]="pageSize"
          [totalCount]="total"
          [showControls]="true"
          [showExport]="true"
          [showActions]="false"
          (pageChange)="onPage($event)"
          (refreshData)="search()">
        </app-professional-table>

        <!-- Actions column template -->
        <ng-template #actionsTpl let-row>
          <button mat-icon-button (click)="toggleExpand(row)" [matTooltip]="isExpanded(row) ? 'Collapse' : 'Expand details'">
            <mat-icon>{{ isExpanded(row) ? 'expand_less' : 'expand_more' }}</mat-icon>
          </button>
          <button mat-icon-button color="primary" [routerLink]="['/fraud', row.idNumber]" matTooltip="View details">
            <mat-icon>visibility</mat-icon>
          </button>
        </ng-template>

        <!-- Expanded details panels -->
        <div class="expanded-details" *ngFor="let r of rows">
          <mat-card class="detail-card" *ngIf="isExpanded(r)">
            <mat-card-header>
              <mat-card-title>{{ r.fullName || r.idNumber }}</mat-card-title>
              <mat-card-subtitle>ID: {{ r.idNumber }}</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <div *ngIf="loadingDetails.has(r.idNumber)" class="details-loading">
                <div class="skeleton-row" *ngFor="let i of [1,2,3]"></div>
              </div>

              <div *ngIf="!loadingDetails.has(r.idNumber || '')">
                <div class="documents-section" *ngIf="getDocuments(r.idNumber || '').length > 0">
                  <h4>Documents ({{ getDocuments(r.idNumber || '').length }})</h4>
                  <div class="documents-list">
                    <div class="document-item" *ngFor="let doc of getDocuments(r.idNumber || '')" (click)="openDocument(doc)" style="cursor:pointer">
                      <mat-icon class="doc-icon">{{ getDocumentIcon(doc.type) }}</mat-icon>
                      <div class="doc-info">
                        <span class="doc-name">{{ doc.name }}</span>
                        <span class="doc-size" *ngIf="doc.size">{{ formatFileSize(doc.size) }}</span>
                      </div>
                      <button mat-icon-button type="button" (click)="$event.stopPropagation(); openDocument(doc)" matTooltip="Open">
                        <mat-icon>open_in_new</mat-icon>
                      </button>
                    </div>
                  </div>
                </div>

                <div class="no-docs" *ngIf="getDocuments(r.idNumber || '').length === 0">
                  <mat-icon class="empty-icon">insert_drive_file</mat-icon>
                  <span>No documents found</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
      </mat-card-content>
    </mat-card>
  </div>
  `,
  styles: [`
    .search-page { max-width: var(--container-max-width); margin: 0 auto; padding: var(--space-lg); }
    .card { background: rgba(255,255,255,0.95); backdrop-filter: blur(10px); border-radius: var(--border-radius); box-shadow: var(--shadow-lg); border: 1px solid rgba(255,255,255,0.2); }
    .search-hero { margin-bottom: var(--space-2xl); }
    .hero-header { display:flex; align-items:center; justify-content:space-between; gap: var(--space-lg); padding: var(--space-lg); border-bottom: 1px solid rgba(0,0,0,0.06); }
    .hero-title { display:flex; align-items:center; gap: var(--space-md); }
    .hero-icon { font-size: 36px; color: var(--primary); }
    h1 { margin: 0 0 var(--space-xs) 0; }
    .subtitle { margin: 0; color: rgba(0,0,0,0.6); }
    .mode-toggle { background: rgba(0,0,0,0.03); border-radius: 20px; }
    .hero-form { display:flex; gap: var(--space-md); padding: var(--space-lg); }
    .query-field { flex:1; }
    .search-btn mat-icon { margin-right: 6px; }
    .results-card mat-card-header { padding: var(--space-lg); border-bottom: 1px solid rgba(0,0,0,0.06); }
    .results-card mat-card-content { padding: var(--space-lg); }
    .skeleton-row { height: 18px; margin-bottom: 12px; border-radius: 6px; background: linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%); background-size: 200% 100%; animation: loading 1.6s infinite; }
    @keyframes loading { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
    .empty { text-align:center; padding: var(--space-2xl) 0; color: rgba(0,0,0,0.6); }
    .empty-icon { font-size: 48px; color: rgba(0,0,0,0.25); margin-bottom: var(--space-md); }
    .empty-actions { display:flex; gap: var(--space-md); justify-content:center; margin-top: var(--space-lg); }
    @media (max-width: 768px) { .hero-form { flex-direction: column; } }
  `]
  ,
  standalone: false
})
export class SearchComponent implements OnInit, AfterViewInit {
  form: FormGroup;
  rows: any[] = [];
  private allRows: any[] = [];
  columns: any[] = [
    { key: 'idNumber', label: 'ID Number', sortable: true },
    { key: 'fullName', label: 'Name', sortable: true },
    { key: 'count', label: 'Count', sortable: true },
    { key: 'actions', label: 'Actions' }
  ];
  loading = false;
  searched = false;
  matchMode: 'startsWith' | 'exact' = 'startsWith';
  pageIndex = 0;
  pageSize = 10;
  total = 0;
  expanded = new Set<string>();
  detailsMap: Record<string, any> = {};
  loadingDetails = new Set<string>();

  @ViewChild('actionsTpl') actionsTpl!: TemplateRef<any>;

  constructor(private fb: FormBuilder, private http: HttpClient, private cfg: AppConfigService) {
    this.form = this.fb.group({ idNumber: [''] });
  }

  ngOnInit(): void {
    this.form.get('idNumber')!.valueChanges.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(() => this.search(true));
  }

  ngAfterViewInit(): void {
    // Attach actions template to the actions column
    const idx = this.columns.findIndex(c => c.key === 'actions');
    if (idx !== -1) {
      this.columns[idx] = { ...this.columns[idx], template: this.actionsTpl };
    }
  }

  clear() {
    this.form.patchValue({ idNumber: '' });
    this.rows = [];
    this.searched = false;
  }

  search(isAuto = false) {
    const id = (this.form.value.idNumber || '').trim();
    if (!id) { this.rows = []; if (!isAuto) this.searched = true; return; }
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.loading = true;
    const params: any = { idNumber: id, mode: this.matchMode, page: this.pageIndex, pageSize: this.pageSize };
    this.http.get<any>(`${base}/fraudsters/search`, { params }).subscribe({
      next: (r) => {
        const results = r?.results || [];
        const total = r?.total ?? results.length;
        this.total = total;
        // If backend doesn't paginate, slice client-side
        if (r?.total === undefined) {
          this.allRows = results;
          const start = this.pageIndex * this.pageSize;
          this.rows = this.allRows.slice(start, start + this.pageSize);
        } else {
          this.rows = results;
        }
        this.loading = false;
        this.searched = true;
      },
      error: () => {
        this.rows = [];
        this.loading = false;
        this.searched = true;
      }
    });
  }

  onPage(event: any) {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    // If we have allRows (client-side), just re-slice; else re-query
    if (this.allRows.length > 0 && this.total === this.allRows.length) {
      const start = this.pageIndex * this.pageSize;
      this.rows = this.allRows.slice(start, start + this.pageSize);
    } else {
      this.search(true);
    }
  }

  isExpanded(row: any): boolean {
    return this.expanded.has(row.idNumber);
  }

  toggleExpand(row: any) {
    const id = row.idNumber;
    if (this.expanded.has(id)) {
      this.expanded.delete(id);
      return;
    }
    this.expanded.add(id);
    if (!this.detailsMap[id]) {
      this.fetchDetails(id);
    }
  }

  fetchDetails(idNumber: string) {
    this.loadingDetails.add(idNumber);
    const base = this.cfg.snapshot!.apiBaseUrl;
    this.http.get<any>(`${base}/fraudsters/${idNumber}`).subscribe({
      next: (resp) => {
        this.detailsMap[idNumber] = resp?.fraudster || resp || {};
        this.loadingDetails.delete(idNumber);
      },
      error: () => {
        this.detailsMap[idNumber] = {};
        this.loadingDetails.delete(idNumber);
      }
    });
  }

  getDocuments(idNumber: string): any[] {
    const d = this.detailsMap[idNumber];
    if (!d) return [];
    if (Array.isArray(d.documents) && d.documents.length) return d.documents;
    if (Array.isArray(d.flags) && d.flags.length) {
      const docs: any[] = [];
      d.flags.forEach((f: any) => { if (Array.isArray(f.documents)) docs.push(...f.documents); });
      return docs;
    }
    return [];
  }

  getDocumentIcon(type: string): string {
    if (type?.includes('pdf')) return 'picture_as_pdf';
    if (type?.includes('image')) return 'image';
    return 'insert_drive_file';
  }

  openDocument(doc: any) {
    const url = this.getDocumentUrl(doc);
    if (url) {
      window.open(url, '_blank');
    }
  }

  private getDocumentUrl(doc: any): string | null {
    // Prefer explicit URL, else construct from known uploads path + doc.path
    if (typeof doc?.url === 'string' && doc.url) return doc.url;
    if (typeof doc?.path === 'string' && doc.path) return `/uploads/${doc.path}`;
    return null;
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return '';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}


