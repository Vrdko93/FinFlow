import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  imports: [RouterLink, MatButtonModule],
  template: `<h1>Accounts</h1>
    <p class="subtitle">Balances and reserved funds.</p>
    <section class="panel">
      <h2>Account data unavailable</h2>
      <p>Accounts will be loaded after authentication is connected.</p>
      <a mat-button routerLink="/dashboard">Back to overview</a>
    </section>`,
})
export class Accounts {}
