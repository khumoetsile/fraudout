import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { UserDashboardComponent } from './user-dashboard.component';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { UserGuard } from '../core/guards/role.guard';

const routes: Routes = [
  { path: '', component: UserDashboardComponent, canActivate: [UserGuard], data: { roles: ['USER', 'MODERATOR', 'ADMIN'] } }
];

@NgModule({
  declarations: [UserDashboardComponent, AdminDashboardComponent],
  imports: [SharedModule, RouterModule.forChild(routes)]
})
export class DashboardModule {}


