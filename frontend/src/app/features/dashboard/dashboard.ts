import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Accounts } from '../accounts/accounts';
@Component({
  imports: [RouterLink, MatButtonModule, Accounts],
  template: `<h1>Overview</h1>
    <p class="subtitle">Welcome, {{ auth.username() }}.</p>
    <section class="panel" style="margin-bottom:24px">
      <h2>Quick actions</h2>
      @if (auth.canTransfer()) {
        <a mat-flat-button routerLink="/transfers/new">New transfer</a>
      }
      <a mat-button routerLink="/accounts">View accounts</a>
    </section>
    <app-account-overview />`,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
}
