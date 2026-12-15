import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Subject,
  catchError,
  combineLatest,
  exhaustMap,
  map,
  of,
  startWith,
  switchMap,
  takeWhile,
  timer,
} from 'rxjs';
import { BankingApi, Transfer, errorMessage, terminal } from '../../core/api/banking';
@Component({
  imports: [FormsModule, MatButtonModule],
  template: `<h1>Transfer status</h1>
    <form class="panel form-panel" (ngSubmit)="track()">
      <label for="transfer-id">Transfer ID</label
      ><input id="transfer-id" name="id" [(ngModel)]="lookup" required /><button mat-flat-button>
        Track transfer
      </button>
    </form>
    @if (result(); as r) {
      @if (r.error) {
        <p role="alert">{{ r.error }}</p>
        <button mat-button (click)="refresh.next()">Retry lookup</button>
      } @else if (r.transfer; as t) {
        <section class="panel" style="margin-top:16px">
          <h2>{{ t.state }}</h2>
          <p>ID: {{ t.id }}</p>
          <p>{{ t.sender }} → {{ t.receiver }}</p>
          <p>Amount: {{ t.amount }}</p>
          @if (t.state === 'REVERSED') {
            <p>Transfer reversed; funds restored.</p>
          }
          @if (t.state === 'FAILED') {
            <p>Transfer failed.</p>
          }
          @if (!isTerminal(t)) {
            <p role="status">Checking status automatically…</p>
          }
        </section>
      } @else if (r.loading) {
        <p role="status">Loading transfer…</p>
      }
    }`,
})
export class TransferStatus {
  private readonly api = inject(BankingApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected lookup = '';
  protected readonly refresh = new Subject<void>();
  protected readonly isTerminal = terminal;
  protected readonly result = toSignal(
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        const id = params.get('id');
        this.lookup = id ?? '';
        const initial = { transfer: null as Transfer | null, error: '', loading: !!id };
        if (!id) return of(initial);
        return timer(0, 2000).pipe(
          exhaustMap(() =>
            this.api.transfer(id).pipe(
              map((transfer) => ({ ...initial, transfer, loading: false })),
              catchError((e) => of({ ...initial, error: errorMessage(e), loading: false })),
            ),
          ),
          takeWhile((r) => !r.error && !!r.transfer && !terminal(r.transfer), true),
          startWith(initial),
        );
      }),
    ),
  );
  protected track(): void {
    const id = this.lookup.trim();
    if (id) {
      if (id === this.route.snapshot.paramMap.get('id')) this.refresh.next();
      else void this.router.navigate(['/transfers', id]);
    }
  }
}
