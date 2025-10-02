import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { SharedModule } from '../shared/shared.module';
import { SearchComponent } from './search.component';
import { FraudsterDetailsComponent } from './fraudster-details.component';
import { FlagFormComponent, FlagPreviewDialog } from './flag-form.component';
import { MyFlagsComponent } from './myflags.component';
import { UserGuard } from '../core/guards/role.guard';

const routes: Routes = [
  { path: '', redirectTo: 'search', pathMatch: 'full' },
  { path: 'search', component: SearchComponent, canActivate: [UserGuard], data: { roles: ['USER', 'MODERATOR', 'ADMIN'] } },
  { path: 'flag', component: FlagFormComponent, canActivate: [UserGuard], data: { roles: ['USER', 'MODERATOR', 'ADMIN'] } },
  { path: 'myflags', component: MyFlagsComponent, canActivate: [UserGuard], data: { roles: ['USER', 'MODERATOR', 'ADMIN'] } },
  { path: ':idNumber', component: FraudsterDetailsComponent, canActivate: [UserGuard], data: { roles: ['USER', 'MODERATOR', 'ADMIN'] } }
];

@NgModule({
  declarations: [
    SearchComponent,
    FraudsterDetailsComponent,
    FlagFormComponent,
    MyFlagsComponent,
    FlagPreviewDialog
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatChipsModule,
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
    SharedModule,
    RouterModule.forChild(routes)
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class FraudModule {}


