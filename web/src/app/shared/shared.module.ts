import { NgModule, Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, Injectable, ContentChild, TemplateRef } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatCardModule } from '@angular/material/card';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { SelectionModel } from '@angular/cdk/collections';

// Table interfaces
export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  sticky?: boolean;
  width?: string;
  minWidth?: string;
  template?: any;
}

export interface Sort {
  key: string;
  direction: 'asc' | 'desc';
}

// CSV Export Service
@Injectable({ providedIn: 'root' })
export class CsvExportService {
  exportToCsv(filename: string, headers: string[], data: any[][]) {
    const csvContent = [
      headers.join(','),
      ...data.map(row => row.map(cell => `"${cell || ''}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
}

// Professional Table Component
@Component({
  selector: 'app-professional-table',
  template: `
  <div class="professional-table-container">
    <!-- Table Controls -->
    <div class="table-controls" *ngIf="showControls">
      <div class="controls-left">
        <!-- Density Toggle -->
        <mat-button-toggle-group
          name="density"
          aria-label="Table density"
          [value]="density"
          (change)="onDensityChange($event.value)">
          <mat-button-toggle value="comfortable" matTooltip="Comfortable">
            <mat-icon>view_module</mat-icon>
          </mat-button-toggle>
          <mat-button-toggle value="compact" matTooltip="Compact">
            <mat-icon>view_list</mat-icon>
          </mat-button-toggle>
        </mat-button-toggle-group>

        <!-- Bulk Actions -->
        <div class="bulk-actions" *ngIf="selectedRows.length > 0">
          <span class="selection-count">{{ selectedRows.length }} selected</span>
          <ng-content select="[bulk-actions]"></ng-content>
        </div>
      </div>

      <div class="controls-right">
        <!-- Export -->
        <button
          mat-icon-button
          matTooltip="Export to CSV"
          (click)="exportToCSV()"
          *ngIf="showExport">
          <mat-icon>get_app</mat-icon>
        </button>

        <!-- Refresh -->
        <button
          mat-icon-button
          matTooltip="Refresh data"
          (click)="refresh()"
          [disabled]="loading">
          <mat-icon [class.rotating]="loading">refresh</mat-icon>
        </button>
      </div>
    </div>

    <!-- Table Card -->
    <mat-card class="table-card" [class.loading]="loading">
      <mat-card-content class="table-content">
        <!-- Loading State -->
        <div class="loading-state" *ngIf="loading && !dataSource?.length">
          <div class="skeleton-row" *ngFor="let _ of skeletonRows">
            <div class="skeleton-cell" *ngFor="let _ of displayedColumns">
              <div class="skeleton-shimmer"></div>
            </div>
          </div>
        </div>

        <!-- Error State -->
        <div class="error-state" *ngIf="error && !loading">
          <mat-icon class="error-icon">error</mat-icon>
          <h3>Something went wrong</h3>
          <p>{{ error }}</p>
          <button mat-raised-button color="primary" (click)="refresh()">
            Try Again
          </button>
        </div>

        <!-- Empty State -->
        <div class="empty-state" *ngIf="!loading && !error && (!dataSource || dataSource.length === 0)">
          <mat-icon class="empty-icon">{{ emptyStateIcon }}</mat-icon>
          <h3>{{ emptyStateTitle }}</h3>
          <p>{{ emptyStateDescription }}</p>
          <ng-content select="[empty-state-actions]"></ng-content>
        </div>

        <!-- Actual Table -->
        <table
          mat-table
          [dataSource]="dataSource"
          [class.sticky-header]="stickyHeader"
          [class.selectable-rows]="selectable"
          [class.compact]="density === 'compact'"
          class="professional-table"
          *ngIf="!loading && !error && dataSource && dataSource.length > 0">

          <!-- Selection Column -->
          <ng-container matColumnDef="select" *ngIf="selectable">
            <th mat-header-cell *matHeaderCellDef class="select-column">
              <mat-checkbox
                (change)="$event ? masterToggle() : null"
                [checked]="selection.hasValue() && isAllSelected()"
                [indeterminate]="selection.hasValue() && !isAllSelected()"
                [aria-label]="checkboxLabel()">
              </mat-checkbox>
            </th>
            <td mat-cell *matCellDef="let row" class="select-column">
              <mat-checkbox
                (click)="$event.stopPropagation()"
                (change)="$event ? selection.toggle(row) : null"
                [checked]="selection.isSelected(row)"
                [aria-label]="checkboxLabel(row)">
              </mat-checkbox>
            </td>
          </ng-container>

          <!-- Dynamic Columns -->
          <ng-container
            *ngFor="let column of displayedColumns"
            [matColumnDef]="column.key">

            <th
              mat-header-cell
              *matHeaderCellDef
              [class.sortable]="column.sortable"
              [class.sticky]="column.sticky"
              [style.width]="column.width"
              [style.min-width]="column.minWidth">

              <div class="header-content" [class.sortable]="column.sortable" (click)="column.sortable && sortBy(column.key)">
                <span>{{ column.label }}</span>
                <mat-icon
                  *ngIf="column.sortable"
                  class="sort-icon"
                  [class.active]="sort?.key === column.key">
                  {{ getSortIcon(column.key) }}
                </mat-icon>
              </div>
            </th>

            <td
              mat-cell
              *matCellDef="let row"
              [class.sticky]="column.sticky"
              [style.width]="column.width"
              [style.min-width]="column.minWidth">

              <ng-container *ngIf="!column.template">
                {{ getCellValue(row, column.key) }}
              </ng-container>

              <ng-container *ngTemplateOutlet="column.template; context: { $implicit: row, column: column }">
              </ng-container>
            </td>
          </ng-container>

          <!-- Row Actions -->
          <ng-container matColumnDef="actions" *ngIf="showActions">
            <th mat-header-cell *matHeaderCellDef class="actions-column">
              <span *ngIf="actionsLabel">{{ actionsLabel }}</span>
            </th>
            <td mat-cell *matCellDef="let row" class="actions-column">
              <ng-container *ngTemplateOutlet="rowActionsTemplate; context: { $implicit: row }"></ng-container>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="visibleColumns"></tr>
          <tr
            mat-row
            *matRowDef="let row; columns: visibleColumns;"
            [class.selected]="selection.isSelected(row)"
            (click)="selectable && onRowClick(row)">
          </tr>
        </table>

        <!-- Pagination -->
        <mat-paginator
          *ngIf="showPagination && dataSource && dataSource.length > 0"
          [pageSizeOptions]="pageSizeOptions"
          [pageSize]="pageSize"
          [length]="totalCount"
          (page)="onPageChange($event)"
          class="table-paginator">
        </mat-paginator>
      </mat-card-content>
    </mat-card>
  </div>
  `,
  styles: [`
    .professional-table-container {
      width: 100%;
    }

    .table-controls {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-lg);
      padding: var(--space-md);
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(10px);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow-sm);
    }

    .controls-left, .controls-right {
      display: flex;
      align-items: center;
      gap: var(--space-md);
    }

    .bulk-actions {
      display: flex;
      align-items: center;
      gap: var(--space-md);
    }

    .selection-count {
      font-size: var(--text-sm);
      color: var(--primary-dark);
      font-weight: 500;
    }

    .table-card {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow-lg);
      border: 1px solid rgba(255, 255, 255, 0.2);
      overflow: hidden;
    }

    .table-content {
      position: relative;
    }

    /* Loading State */
    .loading-state {
      padding: var(--space-xl);
    }

    .skeleton-row {
      display: flex;
      margin-bottom: var(--space-md);
    }

    .skeleton-cell {
      flex: 1;
      margin-right: var(--space-lg);
      height: 16px;
      background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
    }

    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }

    /* Error State */
    .error-state {
      text-align: center;
      padding: var(--space-2xl);
    }

    .error-icon {
      font-size: 4rem;
      color: var(--warn);
      margin-bottom: var(--space-lg);
    }

    /* Empty State */
    .empty-state {
      text-align: center;
      padding: var(--space-2xl);
      color: rgba(0, 0, 0, 0.6);
    }

    .empty-icon {
      font-size: 4rem;
      margin-bottom: var(--space-lg);
      opacity: 0.5;
    }

    /* Table Styles */
    .professional-table {
      width: 100%;
      border-collapse: collapse;
    }

    .professional-table.sticky-header th {
      position: sticky;
      top: 0;
      z-index: 10;
      background: rgba(248, 249, 250, 0.95);
      backdrop-filter: blur(10px);
    }

    .professional-table.compact {
      font-size: var(--text-sm);
    }

    .professional-table.compact th,
    .professional-table.compact td {
      padding: var(--space-xs) var(--space-sm);
    }

    .header-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
    }

    .header-content.sortable:hover {
      color: var(--primary);
    }

    .sort-icon {
      font-size: 16px;
      opacity: 0.5;
      transition: all 0.3s ease;
    }

    .sort-icon.active {
      opacity: 1;
      color: var(--primary);
    }

    /* Row Selection */
    .professional-table.selectable-rows tr:hover {
      background-color: rgba(25, 118, 210, 0.04);
      cursor: pointer;
    }

    .professional-table.selectable-rows tr.selected {
      background-color: rgba(25, 118, 210, 0.08);
    }

    /* Column Styles */
    .select-column {
      width: 48px;
      padding: 0 var(--space-sm) !important;
    }

    .actions-column {
      width: 120px;
      text-align: center;
    }

    /* Pagination */
    .table-paginator {
      border-top: 1px solid rgba(0, 0, 0, 0.1);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .table-controls {
        flex-direction: column;
        gap: var(--space-md);
        align-items: stretch;
      }

      .controls-left, .controls-right {
        justify-content: center;
      }

      .professional-table {
        font-size: var(--text-sm);
      }
    }
  `],
  standalone: false
})
export class ProfessionalTableComponent implements OnInit, OnChanges {
  @Input() dataSource: any[] = [];
  @Input() displayedColumns: TableColumn[] = [];
  @Input() selectable = false;
  @Input() showControls = true;
  @Input() showPagination = true;
  @Input() showExport = true;
  @Input() showActions = true;
  @Input() actionsLabel = 'Actions';
  @Input() pageSize = 10;
  @Input() pageSizeOptions = [5, 10, 25, 50];
  @Input() totalCount = 0;
  @Input() loading = false;
  @Input() error = '';
  @Input() emptyStateIcon = 'inbox';
  @Input() emptyStateTitle = 'No data available';
  @Input() emptyStateDescription = 'There are no items to display at the moment.';
  @Input() density: 'comfortable' | 'compact' = 'comfortable';
  @Input() stickyHeader = true;

  @ContentChild('rowActions', { static: false }) rowActionsTemplate!: TemplateRef<any>;

  @Output() rowClick = new EventEmitter<any>();
  @Output() selectionChange = new EventEmitter<any[]>();
  @Output() sortChange = new EventEmitter<Sort>();
  @Output() pageChange = new EventEmitter<PageEvent>();
  @Output() refreshData = new EventEmitter<void>();

  selectedRows: any[] = [];
  selection = new SelectionModel<any>(true, []);
  sort: Sort | null = null;
  skeletonRows = Array(5);

  get visibleColumns(): string[] {
    const columns = [...this.displayedColumns.map(col => col.key)];
    if (this.selectable) columns.unshift('select');
    if (this.showActions) columns.push('actions');
    return columns;
  }

  constructor(private csvService: CsvExportService) {}

  ngOnInit() {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['dataSource'] && this.selectable) {
      this.updateSelection();
    }
  }

  getCellValue(row: any, key: string): any {
    return key.split('.').reduce((obj, k) => obj?.[k], row);
  }

  onRowClick(row: any) {
    this.rowClick.emit(row);
  }

  onDensityChange(density: 'comfortable' | 'compact') {
    this.density = density;
  }

  sortBy(key: string) {
    if (!this.displayedColumns.find(col => col.key === key)?.sortable) return;

    this.sort = this.sort?.key === key && this.sort.direction === 'asc'
      ? { key, direction: 'desc' }
      : { key, direction: 'asc' };

    this.sortChange.emit(this.sort);
  }

  getSortIcon(key: string): string {
    if (this.sort?.key !== key) return 'sort';
    return this.sort.direction === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }

  onPageChange(event: PageEvent) {
    this.pageChange.emit(event);
  }

  masterToggle() {
    this.isAllSelected() ?
      this.selection.clear() :
      this.dataSource.forEach(row => this.selection.select(row));

    this.updateSelectedRows();
  }

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.length;
    return numSelected === numRows;
  }

  checkboxLabel(row?: any): string {
    if (!row) {
      return `${this.isAllSelected() ? 'select' : 'deselect'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row`;
  }

  private updateSelection() {
    this.selection.clear();
    this.selectedRows = [];
  }

  private updateSelectedRows() {
    this.selectedRows = this.selection.selected;
    this.selectionChange.emit(this.selectedRows);
  }

  exportToCSV() {
    const headers = this.displayedColumns.map(col => col.label);
    const data = this.dataSource.map(row =>
      this.displayedColumns.map(col => this.getCellValue(row, col.key))
    );

    this.csvService.exportToCsv('data-export.csv', headers, data);
  }

  refresh() {
    this.refreshData.emit();
  }
}

// Shared Module Declaration
@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatSidenavModule,
    MatListModule,
    MatSnackBarModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatCardModule,
    MatBadgeModule,
    MatMenuModule,
    MatDialogModule,
    MatProgressBarModule,
    MatChipsModule,
    MatStepperModule,
    MatButtonToggleModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  declarations: [ProfessionalTableComponent],
  exports: [
    CommonModule,
    DatePipe,
    TitleCasePipe,
    ReactiveFormsModule,
    FormsModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatSidenavModule,
    MatListModule,
    MatSnackBarModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatCardModule,
    MatBadgeModule,
    MatMenuModule,
    MatDialogModule,
    MatProgressBarModule,
    MatChipsModule,
    MatStepperModule,
    MatButtonToggleModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatNativeDateModule,
    ProfessionalTableComponent
  ]
})
export class SharedModule {}
