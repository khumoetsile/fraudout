import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { RouterModule } from '@angular/router';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { NotificationsBellComponent } from './notifications-bell.component';

@NgModule({
  declarations: [NotificationsPanelComponent, NotificationsBellComponent],
  imports: [SharedModule],
  exports: [NotificationsBellComponent, NotificationsPanelComponent]
})
export class NotificationsModule {}


