import { NgModule, APP_INITIALIZER } from '@angular/core';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { SharedModule } from '../shared/shared.module';
import { MainLayoutComponent } from './layout/main-layout.component';
import { SidebarComponent } from './layout/sidebar.component';
import { AppConfigService } from './services/app-config.service';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { ErrorInterceptor } from './interceptors/error.interceptor';
import { NotificationsBellComponent } from '../notifications/notifications-bell.component';
import { NotificationsPanelComponent } from '../notifications/notifications-panel.component';
import { DatePipe, TitleCasePipe } from '@angular/common';

export function initConfig(config: AppConfigService) {
  return () => config.load();
}

@NgModule({
  declarations: [MainLayoutComponent, SidebarComponent, NotificationsBellComponent, NotificationsPanelComponent],
  imports: [SharedModule, HttpClientModule, RouterModule, ReactiveFormsModule, FormsModule],
  exports: [MainLayoutComponent, SidebarComponent],
  providers: [
    AppConfigService,
    DatePipe,
    TitleCasePipe,
    { provide: APP_INITIALIZER, useFactory: initConfig, deps: [AppConfigService], multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
  ]
})
export class CoreModule {}


