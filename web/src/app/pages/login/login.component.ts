import { Component } from '@angular/core';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  template: `
    <div class="card">
      <h1>WorkOS POC</h1>
      <button (click)="signIn()">Sign In</button>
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
        text-align: center;
      }
      h1 {
        margin-bottom: 1.5rem;
        font-size: 1.5rem;
      }
    `,
  ],
})
export class LoginComponent {
  constructor(private auth: AuthService) {}

  signIn(): void {
    this.auth.login();
  }
}
