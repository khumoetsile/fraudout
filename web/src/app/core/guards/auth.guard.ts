import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private router: Router) {}
  canActivate(): boolean {
    const token = localStorage.getItem('fraudout_token');
    if (!token) {
      this.router.navigate(['/auth/login']);
      return false;
    }
    return true;
  }
}


