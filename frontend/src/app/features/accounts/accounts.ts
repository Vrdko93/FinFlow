import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { Account, BankingApi, errorMessage } from '../../core/api/banking';

@Component({
  selector: 'app-account-overview',
  imports: [CurrencyPipe, RouterLink, MatButtonModule],
  template: `
    <h1>Accounts</h1>
    <p class="subtitle">Balances and reserved funds.</p>
    <button mat-stroked-button (click)="refresh.next()">Refresh</button>
    @if (loading()) {
      <p role="status">Loading accounts…</p>
    }
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    }
    @for (a of accounts(); track a.id) {
      <section class="panel" style="margin-top:16px">
        <h2>{{ a.owner_name }} · {{ a.id }}</h2>
        <p>Balance: {{ a.balance | currency: a.currency }}</p>
        <p>Reserved: {{ a.reserved | currency: a.currency }}</p>
        <p>
          <strong>Available: {{ a.balance - a.reserved | currency: a.currency }}</strong>
        </p>
        <a mat-button [routerLink]="['/accounts', a.id, 'ledger']">View ledger</a>
      </section>
    } @empty {
      @if (!loading() && !error()) {
        <p>No accounts available.</p>
      }
    }
  `,
})
export class Accounts {
  private readonly api = inject(BankingApi);
  protected readonly refresh = new Subject<void>();
  protected readonly accounts = signal<Account[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  constructor() {
    this.refresh
      .pipe(
        startWith(undefined),
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          this.accounts.set([]);
          return this.api.accounts().pipe(
            map((rows) => ({ rows, error: '' })),
            catchError((e) => of({ rows: [], error: errorMessage(e) })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.accounts.set(result.rows);
        this.error.set(result.error);
        this.loading.set(false);
      });
  }
}
