import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';

const TOKEN_KEY = 'workos_access_token';
const USER_KEY = 'workos_user';

export interface WorkosUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
  organizationId: string | null;
}

interface AuthResponse {
  access_token: string;
  user?: {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    profile_picture_url: string | null;
  };
  organization_id?: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  isAuthenticated$ = new BehaviorSubject<boolean>(this.hasToken());

  constructor(private http: HttpClient) {}

  private hasToken(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getUser(): WorkosUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  /**
   * Redirect to WorkOS AuthKit hosted login page.
   */
  login(): void {
    const params = new URLSearchParams({
      client_id: environment.workosClientId,
      redirect_uri: environment.workosRedirectUri,
      response_type: 'code',
      provider: 'authkit',
    });
    window.location.href = `https://api.workos.com/user_management/authorize?${params}`;
  }

  /**
   * Exchange the authorization code for an access token via our Spring Boot API.
   * Also stores user profile info returned by WorkOS.
   */
  async handleCallback(code: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<AuthResponse>(`${environment.apiUrl}/api/auth/callback`, { code })
    );
    if (res?.access_token) {
      localStorage.setItem(TOKEN_KEY, res.access_token);

      if (res.user) {
        const user: WorkosUser = {
          id: res.user.id,
          email: res.user.email,
          firstName: res.user.first_name,
          lastName: res.user.last_name,
          profilePictureUrl: res.user.profile_picture_url,
          organizationId: res.organization_id ?? null,
        };
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      }

      this.isAuthenticated$.next(true);
    }
  }

  /**
   * Revoke the WorkOS session server-side by redirecting to the logout endpoint,
   * then clean up local storage. WorkOS redirects back to the app homepage URL
   * configured in the dashboard after session revocation.
   */
  logout(): void {
    const token = localStorage.getItem(TOKEN_KEY);

    // Clean up local state first
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.isAuthenticated$.next(false);

    // Extract the session ID (sid) from the JWT to revoke the server-side session
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.sid) {
          const params = new URLSearchParams({
            session_id: payload.sid,
            return_to: environment.workosRedirectUri.replace('/callback', '/login'),
          });
          window.location.href = `https://api.workos.com/user_management/sessions/logout?${params}`;
          return;
        }
      } catch {
        // If JWT parsing fails, fall through to local-only logout
      }
    }
  }
}
