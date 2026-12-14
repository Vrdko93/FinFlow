import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';

@Component({
  imports: [RouterLink, MatButtonModule, MatCardModule],
  template: `
    <h1>Overview</h1>
    <p class="subtitle">Manage your accounts and transfers securely.</p>
    <div class="panel-grid">
      <section class="balance-panel">
        <p>Available balance</p>
        <strong>—</strong>
        <p>Account integration pending</p>
      </section>
      <mat-card appearance="outlined"
        ><mat-card-header><mat-card-title>Quick actions</mat-card-title></mat-card-header>
        <mat-card-content class="actions">
          @if (auth.canTransfer()) {
            <a mat-flat-button routerLink="/transfers/new">New transfer</a>
          }
          <a mat-stroked-button routerLink="/accounts">View accounts</a></mat-card-content
        >
      </mat-card>
    </div>
    <section class="panel">
      <h2>Account activity</h2>
      <p>No live account data is available in this preview.</p>
    </section>
  `,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
}
