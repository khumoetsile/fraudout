import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthGuard } from '../core/guards/auth.guard';
import { ReportsComponent } from './reports.component';
import { InsightsComponent } from './insights.component';

@NgModule({
  declarations: [
    ReportsComponent,
    InsightsComponent
  ],
  imports: [
    CommonModule,
    RouterModule.forChild([
      { path: '', component: ReportsComponent, canActivate: [AuthGuard] },
      { path: 'insights', component: InsightsComponent, canActivate: [AuthGuard] }
    ]),
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ]
})
export class ReportsModule { }
