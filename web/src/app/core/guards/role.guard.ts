import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR';
export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private router: Router, private snackBar: MatSnackBar) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const role = localStorage.getItem('fraudout_role') as UserRole;
    const status = localStorage.getItem('fraudout_status') as UserStatus;

    // Check if user is authenticated
    if (!role || !status) {
      this.snackBar.open('Please log in to access this area', 'Login', {
        duration: 5000
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return false;
    }

    // Check if user account is approved
    if (status !== 'APPROVED') {
      this.snackBar.open('Your account is pending approval', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/auth/login']);
      return false;
    }

    // Check role-based access
    const requiredRoles = route.data['roles'] as UserRole[];
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRequiredRole = requiredRoles.includes(role);

      if (!hasRequiredRole) {
        this.snackBar.open('Access denied: Insufficient permissions', 'Close', {
          duration: 5000
        });

        // Redirect based on user role
        switch (role) {
          case 'USER':
            this.router.navigate(['/dashboard']);
            break;
          case 'MODERATOR':
            this.router.navigate(['/fraud/search']);
            break;
          case 'ADMIN':
            this.router.navigate(['/admin/users']);
            break;
          default:
            this.router.navigate(['/dashboard']);
        }
        return false;
      }
    }

    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private router: Router, private snackBar: MatSnackBar) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const role = localStorage.getItem('fraudout_role') as UserRole;
    const status = localStorage.getItem('fraudout_status') as UserStatus;

    // Check authentication
    if (!role || !status) {
      this.snackBar.open('Please log in to access admin features', 'Login', {
        duration: 5000
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return false;
    }

    // Check approval status
    if (status !== 'APPROVED') {
      this.snackBar.open('Your account is pending approval', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/auth/login']);
      return false;
    }

    // Check admin access
    if (role !== 'ADMIN') {
      this.snackBar.open('Access denied: Admin privileges required', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/dashboard']);
      return false;
    }

    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class ModeratorGuard implements CanActivate {
  constructor(private router: Router, private snackBar: MatSnackBar) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const role = localStorage.getItem('fraudout_role') as UserRole;
    const status = localStorage.getItem('fraudout_status') as UserStatus;

    // Check authentication
    if (!role || !status) {
      this.snackBar.open('Please log in to access this area', 'Login', {
        duration: 5000
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return false;
    }

    // Check approval status
    if (status !== 'APPROVED') {
      this.snackBar.open('Your account is pending approval', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/auth/login']);
      return false;
    }

    // Check moderator or admin access
    if (role !== 'MODERATOR' && role !== 'ADMIN') {
      this.snackBar.open('Access denied: Moderator privileges required', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/dashboard']);
      return false;
    }

    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class UserGuard implements CanActivate {
  constructor(private router: Router, private snackBar: MatSnackBar) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const role = localStorage.getItem('fraudout_role') as UserRole;
    const status = localStorage.getItem('fraudout_status') as UserStatus;

    // Check authentication
    if (!role || !status) {
      this.snackBar.open('Please log in to access this area', 'Login', {
        duration: 5000
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return false;
    }

    // Check approval status
    if (status !== 'APPROVED') {
      this.snackBar.open('Your account is pending approval', 'Close', {
        duration: 5000
      });
      this.router.navigate(['/auth/login']);
      return false;
    }

    // All approved users can access user routes
    return true;
  }
}


