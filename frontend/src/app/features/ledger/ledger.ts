import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { BankingApi, LedgerEntry, errorMessage } from '../../core/api/banking';
@Component({
  imports: [RouterLink, DecimalPipe],
  styles: [
    `
      .ledger-table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        text-align: left;
        padding: 12px;
        border-bottom: 1px solid #e2e8f0;
        overflow-wrap: anywhere;
      }
    `,
  ],
  template: `<h1>Account ledger</h1>
    <a routerLink="/accounts">Back to accounts</a>
    @if (result(); as r) {
      <p>Account: {{ r.id }}</p>
      @if (r.loading) {
        <p role="status">Loading ledger…</p>
      } @else if (r.error) {
        <p role="alert">{{ r.error }}</p>
      } @else {
        <section class="panel" style="overflow:auto">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>Movement</th>
                <th>Type</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              @for (e of r.rows; track e.movement) {
                <tr>
                  <td>{{ e.movement }}</td>
                  <td>{{ 0 > e.delta ? 'Debit' : 'Credit' }}</td>
                  <td>{{ e.delta | number: '1.2-2' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3">No entries.</td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      }
    }`,
})
export class Ledger {
  private readonly api = inject(BankingApi);
  protected readonly result = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      switchMap((params) => {
        const id = params.get('id') ?? '';
        const initial = { id, rows: [] as LedgerEntry[], error: '', loading: true };
        return this.api.ledger(id).pipe(
          map((rows) => ({ ...initial, rows, loading: false })),
          catchError((e) => of({ ...initial, error: errorMessage(e), loading: false })),
          startWith(initial),
        );
      }),
    ),
  );
}
