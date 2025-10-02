import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfigService } from '../core/services/app-config.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-insights',
  template: `
    <div class="insights-container">
      <div class="insights-header">
        <h1>Insights & Trends</h1>
        <p>Advanced analytics and predictive insights</p>
      </div>

      <div class="insights-content">
        <mat-card class="coming-soon-card">
          <mat-card-content>
            <div class="coming-soon-content">
              <mat-icon>trending_up</mat-icon>
              <h2>Coming Soon</h2>
              <p>Advanced insights and trend analysis will be available here.</p>
              <p>Features will include:</p>
              <ul>
                <li>Fraud pattern detection</li>
                <li>Predictive analytics</li>
                <li>Trend analysis</li>
                <li>Risk assessment models</li>
              </ul>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .insights-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background: #f8fafc;
      min-height: 100vh;
    }

    .insights-header {
      background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
      color: white;
      border-radius: 16px;
      padding: 32px;
      margin-bottom: 32px;
      box-shadow: 0 8px 32px rgba(139, 92, 246, 0.2);
      text-align: center;
    }

    .insights-header h1 {
      font-size: 2.5rem;
      margin: 0 0 8px 0;
      font-weight: 700;
    }

    .insights-header p {
      font-size: 1.1rem;
      opacity: 0.9;
      margin: 0;
    }

    .insights-content {
      display: flex;
      justify-content: center;
    }

    .coming-soon-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      border: 1px solid rgba(0, 0, 0, 0.05);
      max-width: 600px;
      width: 100%;
    }

    .coming-soon-content {
      text-align: center;
      padding: 40px;
    }

    .coming-soon-content mat-icon {
      font-size: 64px;
      color: #8b5cf6;
      margin-bottom: 24px;
    }

    .coming-soon-content h2 {
      font-size: 2rem;
      color: #1e293b;
      margin: 0 0 16px 0;
      font-weight: 700;
    }

    .coming-soon-content p {
      color: #64748b;
      font-size: 1.1rem;
      margin: 0 0 16px 0;
    }

    .coming-soon-content ul {
      text-align: left;
      color: #64748b;
      font-size: 1rem;
      margin: 24px 0 0 0;
      padding-left: 20px;
    }

    .coming-soon-content li {
      margin-bottom: 8px;
    }
  `],
  standalone: false
})
export class InsightsComponent implements OnInit {

  constructor(
    private http: HttpClient,
    private cfg: AppConfigService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    // Future implementation for insights
  }
}
