import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  template: `
  <div class="landing">
    <nav class="nav">
      <div class="brand">
        <div class="logo-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" fill="#6366f1"/>
            <path d="M9 12L11 14L15 10" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <span>Fraud Detection</span>
      </div>
      <div class="nav-actions">
        <button mat-stroked-button (click)="goLogin()">Login</button>
        <button mat-raised-button color="primary" (click)="goRegister()">Get Started</button>
      </div>
    </nav>

    <main class="hero">
      <div class="hero-bg">
        <div class="bg-shape shape-1"></div>
        <div class="bg-shape shape-2"></div>
        <div class="bg-shape shape-3"></div>
      </div>
      <div class="hero-content">
        <div class="hero-badge">
          <mat-icon>security</mat-icon>
          <span>Enterprise Security Platform</span>
        </div>
        <h1>Stay ahead of fraud.<br>
          <span class="gradient-text">Protect your business</span><br>
          with confidence.
        </h1>
        <p>Advanced real-time fraud detection and reporting platform designed for modern businesses. Protect your assets with cutting-edge technology.</p>
        <div class="hero-actions">
          <button mat-raised-button color="primary" size="large" (click)="goRegister()" class="cta-primary">
            <mat-icon>rocket_launch</mat-icon>
            Start Free Trial
          </button>
          <button mat-stroked-button size="large" (click)="goLogin()" class="cta-secondary">
            <mat-icon>login</mat-icon>
            Login to Dashboard
          </button>
        </div>
        <div class="hero-stats">
          <div class="stat">
            <div class="stat-number">99.9%</div>
            <div class="stat-label">Detection Rate</div>
          </div>
          <div class="stat">
            <div class="stat-number">24/7</div>
            <div class="stat-label">Monitoring</div>
          </div>
          <div class="stat">
            <div class="stat-number">500+</div>
            <div class="stat-label">Companies Trust Us</div>
          </div>
        </div>
      </div>
      <div class="hero-visual">
        <div class="dashboard-preview">
          <div class="preview-header">
            <div class="preview-dots">
              <span class="dot red"></span>
              <span class="dot yellow"></span>
              <span class="dot green"></span>
            </div>
            <div class="preview-title">Fraud Detection Dashboard</div>
          </div>
          <div class="preview-content">
            <div class="preview-card">
              <div class="card-icon">
                <mat-icon>analytics</mat-icon>
              </div>
              <div class="card-info">
                <div class="card-title">Fraud Analytics</div>
                <div class="card-metric">1,234</div>
                <div class="card-subtitle">Flags Detected</div>
              </div>
            </div>
            <div class="preview-chart">
              <div class="chart-bars">
                <div class="bar" style="height: 40%"></div>
                <div class="bar" style="height: 70%"></div>
                <div class="bar" style="height: 55%"></div>
                <div class="bar" style="height: 90%"></div>
                <div class="bar" style="height: 65%"></div>
                <div class="bar" style="height: 80%"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <section class="features">
      <div class="container">
        <div class="section-header">
          <h2>Why Choose Fraud Detection?</h2>
          <p>Experience the next generation of fraud prevention technology</p>
        </div>
        <div class="feature-cards">
          <mat-card class="feature-card" *ngFor="let feature of features">
            <div class="card-icon">
              <mat-icon>{{feature.icon}}</mat-icon>
            </div>
            <h3>{{feature.title}}</h3>
            <p>{{feature.description}}</p>
            <div class="card-arrow">
              <mat-icon>arrow_forward</mat-icon>
            </div>
          </mat-card>
        </div>
      </div>
    </section>

    <section class="testimonials">
      <div class="container">
        <h2>What Our Users Say</h2>
        <div class="testimonial-cards">
          <mat-card class="testimonial-card">
            <div class="testimonial-content">
              <p>"Fraud Detection has revolutionized our fraud detection process. We've reduced false positives by 85%."</p>
            </div>
            <div class="testimonial-author">
              <div class="author-avatar">JD</div>
              <div class="author-info">
                <div class="author-name">Jane Doe</div>
                <div class="author-title">Security Director, TechCorp</div>
              </div>
            </div>
          </mat-card>
          <mat-card class="testimonial-card">
            <div class="testimonial-content">
              <p>"The real-time alerts have been game-changing for our business. Highly recommended!"</p>
            </div>
            <div class="testimonial-author">
              <div class="author-avatar">JS</div>
              <div class="author-info">
                <div class="author-name">John Smith</div>
                <div class="author-title">Risk Manager, FinancePlus</div>
              </div>
            </div>
          </mat-card>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="container">
        <div class="footer-content">
          <div class="footer-brand">
            <div class="logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" fill="#6366f1"/>
                <path d="M9 12L11 14L15 10" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <span>Fraud Detection</span>
            <p>Protecting businesses from fraud with advanced AI technology.</p>
          </div>
          <div class="footer-links">
            <div class="link-group">
              <h4>Product</h4>
              <a href="#">Features</a>
              <a href="#">Pricing</a>
              <a href="#">Security</a>
              <a href="#">API</a>
            </div>
            <div class="link-group">
              <h4>Company</h4>
              <a href="#">About</a>
              <a href="#">Careers</a>
              <a href="#">Press</a>
              <a href="#">Contact</a>
            </div>
            <div class="link-group">
              <h4>Support</h4>
              <a href="#">Documentation</a>
              <a href="#">Help Center</a>
              <a href="#">Community</a>
              <a href="#">Status</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <div class="footer-bottom-content">
            <p>© {{year}} Fraud Detection. All rights reserved.</p>
            <div class="footer-bottom-links">
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Service</a>
              <a href="#">Cookie Policy</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  </div>
  `,
  styles: [
    `.landing{font-family:'Inter',sans-serif;background:#fafafa}`,
    `.nav{display:flex;justify-content:space-between;align-items:center;padding:20px 40px;background:rgba(255,255,255,.95);backdrop-filter:blur(10px);border-bottom:1px solid rgba(0,0,0,.1);position:sticky;top:0;z-index:100}`,
    `.brand{display:flex;align-items:center;gap:12px;font-weight:700;font-size:24px;color:#1f2937}`,
    `.logo-icon{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6)}`,
    `.nav-actions{display:flex;gap:12px}`,
    `.hero{min-height:90vh;display:flex;align-items:center;justify-content:space-between;padding:0 40px;position:relative;overflow:hidden}`,
    `.hero-bg{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none}`,
    `.bg-shape{position:absolute;opacity:.1}`,
    `.shape-1{top:10%;right:10%;width:300px;height:300px;border-radius:50%;background:linear-gradient(45deg,#6366f1,#8b5cf6);animation:float 6s ease-in-out infinite}`,
    `.shape-2{bottom:10%;left:10%;width:200px;height:200px;border-radius:30%;background:linear-gradient(45deg,#10b981,#059669);animation:float 8s ease-in-out infinite reverse}`,
    `.shape-3{top:50%;left:50%;transform:translate(-50%,-50%);width:150px;height:150px;border-radius:50%;background:linear-gradient(45deg,#f59e0b,#d97706);animation:float 10s ease-in-out infinite}`,
    `.hero-content{color:#1f2937;max-width:50%;z-index:2}`,
    `.hero-badge{display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:20px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-size:14px;font-weight:500;margin-bottom:24px}`,
    `.hero-badge mat-icon{font-size:18px}`,
    `h1{font-size:56px;font-weight:800;margin:0 0 24px;line-height:1.1}`,
    `.gradient-text{background:linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}`,
    `p{font-size:20px;opacity:.8;margin:0 0 32px;line-height:1.6}`,
    `.hero-actions{display:flex;gap:16px;margin-bottom:40px}`,
    `.cta-primary{background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-weight:600;padding:16px 32px;border-radius:12px;border:none;box-shadow:0 8px 32px rgba(99,102,241,.3);transition:all .3s ease}`,
    `.cta-primary:hover{transform:translateY(-2px);box-shadow:0 12px 40px rgba(99,102,241,.4)}`,
    `.cta-secondary{border:2px solid #e5e7eb;color:#6b7280;font-weight:600;padding:14px 30px;border-radius:12px;background:transparent;transition:all .3s ease}`,
    `.cta-secondary:hover{background:#f9fafb;border-color:#d1d5db}`,
    `.hero-stats{display:flex;gap:32px}`,
    `.stat{text-align:center}`,
    `.stat-number{font-size:24px;font-weight:700;color:#6366f1}`,
    `.stat-label{font-size:14px;color:#6b7280;font-weight:500}`,
    `.hero-visual{display:flex;align-items:center;justify-content:center;z-index:2}`,
    `.dashboard-preview{background:#fff;border-radius:16px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.1);width:400px}`,
    `.preview-header{display:flex;align-items:center;gap:12px;padding-bottom:16px;border-bottom:1px solid #e5e7eb}`,
    `.preview-dots{display:flex;gap:8px}`,
    `.dot{width:12px;height:12px;border-radius:50%}`,
    `.dot.red{background:#ff5f57}`,
    `.dot.yellow{background:#ffbd2e}`,
    `.dot.green{background:#28ca42}`,
    `.preview-title{font-size:14px;font-weight:600;color:#374151}`,
    `.preview-content{display:flex;flex-direction:column;gap:16px}`,
    `.preview-card{display:flex;align-items:center;gap:16px;padding:16px;background:#f8fafc;border-radius:12px}`,
    `.card-icon{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6)}`,
    `.card-icon mat-icon{color:#fff;font-size:24px}`,
    `.card-info{flex:1}`,
    `.card-title{font-size:16px;font-weight:600;color:#374151}`,
    `.card-metric{font-size:24px;font-weight:700;color:#6366f1;margin:4px 0}`,
    `.card-subtitle{font-size:14px;color:#6b7280}`,
    `.preview-chart{display:flex;align-items:end;justify-content:center;gap:8px;padding:16px;background:#f8fafc;border-radius:12px}`,
    `.chart-bars{display:flex;align-items:end;gap:8px;height:60px}`,
    `.bar{width:24px;border-radius:4px;background:linear-gradient(to top,#6366f1,#8b5cf6);animation:barGrow 1s ease-out}`,
    `.container{max-width:1200px;margin:0 auto;padding:0 40px}`,
    `.features{padding:80px 0;background:#fff}`,
    `.section-header{text-align:center;margin-bottom:64px}`,
    `.features h2{font-size:48px;font-weight:700;color:#1f2937;margin:0 0 16px}`,
    `.features p{font-size:20px;color:#6b7280;margin:0}`,
    `.feature-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(350px,1fr));gap:32px}`,
    `.feature-card{position:relative;padding:40px 32px;background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.1);transition:all .3s ease;overflow:hidden}`,
    `.feature-card::before{content:'';position:absolute;top:0;left:0;width:100%;height:4px;background:linear-gradient(90deg,#6366f1,#8b5cf6,#ec4899)}`,
    `.feature-card:hover{transform:translateY(-8px);box-shadow:0 20px 60px rgba(0,0,0,.15)}`,
    `.card-icon{display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:16px;background:linear-gradient(135deg,#6366f1,#8b5cf6);margin:0 auto 24px}`,
    `.card-icon mat-icon{color:#fff;font-size:32px}`,
    `.feature-card h3{font-size:24px;font-weight:600;color:#1f2937;margin:0 0 16px;text-align:center}`,
    `.feature-card p{color:#6b7280;line-height:1.6;text-align:center;margin:0}`,
    `.card-arrow{position:absolute;top:24px;right:24px;opacity:0;transform:translateX(10px);transition:all .3s ease}`,
    `.feature-card:hover .card-arrow{opacity:1;transform:translateX(0)}`,
    `.testimonials{padding:80px 0;background:#f8fafc}`,
    `.testimonials h2{font-size:48px;font-weight:700;color:#1f2937;text-align:center;margin:0 0 64px}`,
    `.testimonial-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(400px,1fr));gap:32px;max-width:900px;margin:0 auto}`,
    `.testimonial-card{padding:32px;background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.1)}`,
    `.testimonial-content{margin-bottom:24px}`,
    `.testimonial-content p{font-size:18px;font-style:italic;color:#4b5563;line-height:1.6;margin:0}`,
    `.testimonial-author{display:flex;align-items:center;gap:16px}`,
    `.author-avatar{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-weight:600;font-size:18px}`,
    `.author-info{flex:1}`,
    `.author-name{font-size:16px;font-weight:600;color:#1f2937;margin:0}`,
    `.author-title{font-size:14px;color:#6b7280;margin:0}`,
    `.footer{background:#1f2937;color:#fff;padding:64px 0 32px}`,
    `.footer-content{display:flex;justify-content:space-between;align-items:start;gap:48px;margin-bottom:48px}`,
    `.footer-brand{display:flex;flex-direction:column;gap:16px}`,
    `.footer-brand p{font-size:16px;color:#9ca3af;margin:0}`,
    `.footer-links{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;flex:1}`,
    `.link-group h4{font-size:18px;font-weight:600;margin:0 0 16px;color:#fff}`,
    `.link-group a{color:#9ca3af;text-decoration:none;transition:color .2s;margin-bottom:8px;display:block}`,
    `.link-group a:hover{color:#fff}`,
    `.footer-bottom{border-top:1px solid #374151;padding-top:32px}`,
    `.footer-bottom-content{display:flex;justify-content:space-between;align-items:center}`,
    `.footer-bottom-links{display:flex;gap:24px}`,
    `.footer-bottom-links a{color:#9ca3af;text-decoration:none;font-size:14px;transition:color .2s}`,
    `.footer-bottom-links a:hover{color:#fff}`,
    `.footer-bottom p{font-size:14px;color:#9ca3af;margin:0}`,
    `@keyframes float{0%,100%{transform:translateY(0px)}50%{transform:translateY(-20px)}}`,
    `@keyframes barGrow{0%{height:0}100%{height:var(--height)}}`
  ],
  standalone: false
})
export class LandingComponent {
  year = new Date().getFullYear();
  features = [
    {
      icon: 'search',
      title: 'Instant Fraud Search',
      description: 'Advanced search capabilities with real-time results and intelligent auto-complete functionality.'
    },
    {
      icon: 'flag',
      title: 'Smart Flagging System',
      description: 'Report suspicious activities with comprehensive evidence collection and detailed reasoning.'
    },
    {
      icon: 'notifications_active',
      title: 'Real-time Alerts',
      description: 'Instant notifications when fraud cases are detected or approved across your organization.'
    },
    {
      icon: 'security',
      title: 'Enterprise Security',
      description: 'Bank-grade security with end-to-end encryption and advanced access controls.'
    },
    {
      icon: 'analytics',
      title: 'Advanced Analytics',
      description: 'Deep insights into fraud patterns with customizable dashboards and reporting.'
    },
    {
      icon: 'group',
      title: 'Multi-user Support',
      description: 'Collaborative platform with role-based permissions and team management features.'
    }
  ];

  constructor(private router: Router) {}
  goRegister(){ this.router.navigate(['/auth/register']); }
  goLogin(){ this.router.navigate(['/auth/login']); }
}


