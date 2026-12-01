
import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, tap } from 'rxjs/operators';

import { ApiService } from './api.service';
import { SessionUser, UserRole } from './models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly api = inject(ApiService);

  private currentUser: SessionUser | null = null;

  // Authenticate using the Node.js backend.
  login(email: string, password: string): Observable<SessionUser> {

    return this.api.login(email, password).pipe(
      map(response => response.user),
      tap(user => {
        this.currentUser = user;
      })
    );
  }

  // Verify the existing backend session.
  checkSession(): Observable<SessionUser | null> {

    return this.api.session().pipe(
      map(response => {
        this.currentUser = response.user;
        return response.user;
      }),
      catchError(() => {
        this.currentUser = null;
        return of(null);
      })
    );
  }

  // Get the current authenticated user.
  getCurrentUser(): SessionUser | null {
    return this.currentUser;
  }

  // Check the user's role.
  hasRole(role: UserRole): boolean {
    return this.currentUser?.role === role;
  }

  // Logout using the backend.
  logout(): Observable<void> {

    return this.api.logout().pipe(
      finalize(() => {
        this.currentUser = null;
      })
    );
  }
}
