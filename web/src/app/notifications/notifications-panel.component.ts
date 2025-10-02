import { Component } from '@angular/core';

@Component({
  selector: 'app-notifications-panel',
  template: `
  <div class="panel">
    <div class="head">
      <h3>Notifications</h3>
      <button mat-stroked-button color="primary">Mark all as read</button>
    </div>
    <div class="list">
      <div class="item" *ngFor="let n of items">New fraud alert – ID: {{n.id}} <span>{{n.time}}</span></div>
    </div>
  </div>
  `,
  styles: [
    `.panel{position:fixed;top:64px;right:16px;width:360px;max-height:70vh;overflow:auto;background:#fff;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:12px}`,
    `.head{display:flex;align-items:center;justify-content:space-between}`,
    `.item{padding:8px 4px;border-bottom:1px solid #eee}`,
    `.item span{color:#789}`
  ],
  standalone: false
})
export class NotificationsPanelComponent {
  items = [
    { id: '123456', time: 'just now' },
    { id: '654321', time: '5m ago' }
  ];
}


