import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService, WorkosUser } from '../../auth/auth.service';
import { environment } from '../../environments/environment';

interface MeResponse {
  message: string;
  userId: string;
  email: string;
  orgId: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      @if (user) {
        <div class="profile-header">
          @if (user.profilePictureUrl) {
            <img class="avatar" [src]="user.profilePictureUrl" alt="Profile" />
          } @else {
            <div class="avatar avatar-fallback">{{ initials }}</div>
          }
          <div>
            <h1 class="name">{{ displayName }}</h1>
            <p class="email">{{ user.email }}</p>
          </div>
        </div>

        <div class="badge authenticated">
          <span class="dot"></span> Authenticated via WorkOS
        </div>

        @if (apiVerified) {
          <div class="badge verified">
            <span class="dot"></span> JWT verified by API
          </div>
        }

        <div class="ids">
          <div class="id-row">
            <span class="id-label">User ID</span>
            <code>{{ user.id }}</code>
          </div>
          @if (user.organizationId) {
            <div class="id-row">
              <span class="id-label">Org ID</span>
              <code>{{ user.organizationId }}</code>
            </div>
          }
        </div>
      } @else if (error) {
        <p class="error">{{ error }}</p>
      } @else {
        <div class="loading">
          <p>Loading...</p>
        </div>
      }

      <button class="sign-out" (click)="signOut()">Sign Out</button>

      @if (signOutMessage) {
        <p class="toast">{{ signOutMessage }}</p>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
      }

      .card {
        max-width: 420px;
        width: 100%;
      }

      .profile-header {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 1.25rem;
      }

      .avatar {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
      }

      .avatar-fallback {
        display: flex;
        align-items: center;
        justify-content: center;
        background: #111827;
        color: #fff;
        font-weight: 600;
        font-size: 1.125rem;
      }

      .name {
        font-size: 1.25rem;
        font-weight: 700;
        margin: 0;
        line-height: 1.3;
      }

      .email {
        margin: 0.125rem 0 0;
        color: #6b7280;
        font-size: 0.875rem;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        font-size: 0.75rem;
        font-weight: 500;
        padding: 0.25rem 0.625rem;
        border-radius: 999px;
        margin-right: 0.5rem;
        margin-bottom: 1.25rem;
      }

      .badge .dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
      }

      .authenticated {
        background: #ecfdf5;
        color: #065f46;
      }
      .authenticated .dot {
        background: #10b981;
      }

      .verified {
        background: #eff6ff;
        color: #1e40af;
      }
      .verified .dot {
        background: #3b82f6;
      }

      .ids {
        background: #f9fafb;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        padding: 0.75rem;
        margin-bottom: 1.5rem;
      }

      .id-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }

      .id-row + .id-row {
        margin-top: 0.5rem;
        padding-top: 0.5rem;
        border-top: 1px solid #e5e7eb;
      }

      .id-label {
        font-size: 0.75rem;
        font-weight: 600;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.025em;
      }

      code {
        font-family: 'SF Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace;
        font-size: 0.75rem;
        color: #374151;
        background: #fff;
        padding: 0.125rem 0.375rem;
        border-radius: 4px;
        border: 1px solid #e5e7eb;
      }

      .sign-out {
        width: 100%;
        background: #fff;
        color: #374151;
        border: 1px solid #d1d5db;
      }
      .sign-out:hover {
        background: #f9fafb;
        border-color: #9ca3af;
      }

      .error {
        color: #dc2626;
        text-align: center;
        margin-bottom: 1rem;
      }

      .loading {
        text-align: center;
        color: #6b7280;
        margin-bottom: 1rem;
      }

      .toast {
        margin-top: 0.75rem;
        color: #16a34a;
        font-size: 0.8125rem;
        text-align: center;
      }
    `,
  ],
})
export class HomeComponent implements OnInit {
  user: WorkosUser | null = null;
  error: string | null = null;
  signOutMessage: string | null = null;
  apiVerified = false;

  get displayName(): string {
    if (!this.user) return '';
    const parts = [this.user.firstName, this.user.lastName].filter(Boolean);
    return parts.length ? parts.join(' ') : this.user.email;
  }

  get initials(): string {
    if (!this.user) return '?';
    if (this.user.firstName && this.user.lastName) {
      return this.user.firstName[0] + this.user.lastName[0];
    }
    return this.user.email[0]?.toUpperCase() ?? '?';
  }

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.user = this.auth.getUser();

    if (!this.user) {
      this.error = 'No user data found. Please sign in again.';
      return;
    }

    // Verify the JWT is still valid by calling /api/me
    const token = this.auth.getToken();
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    this.http.get<MeResponse>(`${environment.apiUrl}/api/me`, { headers }).subscribe({
      next: () => (this.apiVerified = true),
      error: () => (this.error = 'Session expired. Please sign in again.'),
    });
  }

  signOut(): void {
    this.signOutMessage = 'Ending session...';
    // logout() clears local storage and redirects to WorkOS logout endpoint,
    // which revokes the server-side session and redirects back to /login
    this.auth.logout();
  }
}
