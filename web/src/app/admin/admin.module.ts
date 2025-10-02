import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatBadgeModule } from '@angular/material/badge';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatNativeDateModule } from '@angular/material/core';
import { SharedModule } from '../shared/shared.module';
import { UserApprovalsComponent, ApprovalDialogComponent, UserDetailsDialogComponent } from './user-approvals.component';
import { FlagApprovalsComponent, FlagApprovalDialogComponent, FlagDetailsDialogComponent, RejectDialogComponent } from './flag-approvals.component';
import { AdminGuard } from '../core/guards/role.guard';
import { ComparisonsAdminComponent } from './comparisons-admin.component';
import { FlagDetailsComponent } from './flag-details.component';

const routes: Routes = [
  { path: '', redirectTo: 'users', pathMatch: 'full' },
  { path: 'users', component: UserApprovalsComponent, canActivate: [AdminGuard], data: { roles: ['ADMIN'] } },
  { path: 'flags', component: FlagApprovalsComponent, canActivate: [AdminGuard], data: { roles: ['ADMIN'] } },
  { path: 'flags/:id', component: FlagDetailsComponent, canActivate: [AdminGuard], data: { roles: ['ADMIN'] } },
  { path: 'comparisons', component: ComparisonsAdminComponent, canActivate: [AdminGuard], data: { roles: ['ADMIN'] } }
];

@NgModule({
  declarations: [
    UserApprovalsComponent,
    FlagApprovalsComponent,
    ApprovalDialogComponent,
    UserDetailsDialogComponent,
    FlagApprovalDialogComponent,
    FlagDetailsDialogComponent,
    RejectDialogComponent,
    ComparisonsAdminComponent,
    FlagDetailsComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatChipsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatCardModule,
    MatMenuModule,
    MatTableModule,
    MatPaginatorModule,
    MatSelectModule,
    MatTooltipModule,
    MatBadgeModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    MatSnackBarModule,
    MatStepperModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatSlideToggleModule,
    MatNativeDateModule,
    SharedModule,
    RouterModule.forChild(routes)
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AdminModule {}


