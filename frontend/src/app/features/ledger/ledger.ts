import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';

@Component({
  imports: [RouterLink, MatButtonModule],
  template: `<h1>Account ledger</h1>
    <p class="subtitle">Account: {{ accountId() }}</p>
    <section class="panel">
      <h2>Ledger unavailable</h2>
      <p>Debit and credit entries require an authenticated API connection.</p>
      <a mat-button routerLink="/accounts">Back to accounts</a>
    </section>`,
})
export class Ledger {
  protected readonly accountId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
  );
}
