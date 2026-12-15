import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { catchError, of } from 'rxjs';
import { BankingApi, TransferRequest, errorMessage } from '../../core/api/banking';
@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `<h1>New transfer</h1>
    <p class="subtitle">Send money between FinFlow accounts.</p>
    @if (accountError()) {
      <p role="alert">{{ accountError() }}</p>
    }
    <form class="panel form-panel" [formGroup]="form" (ngSubmit)="review()">
      <label for="sender">Sender account</label
      ><select id="sender" formControlName="sender">
        <option value="">Select account</option>
        @for (a of accounts(); track a.id) {
          <option [value]="a.id">{{ a.id }} · {{ a.currency }}</option>
        }
      </select>
      <mat-form-field appearance="outline"
        ><mat-label>Recipient account ID</mat-label><input matInput formControlName="receiver"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Amount</mat-label><input matInput inputmode="decimal" formControlName="amount"
      /></mat-form-field>
      <button mat-flat-button type="submit" [disabled]="form.invalid || !!draft()">
        Review transfer
      </button>
    </form>
    @if (draft(); as d) {
      <section class="panel form-panel" style="margin-top:16px">
        <h2>Confirm transfer</h2>
        <p>{{ d.sender }} → {{ d.receiver }}: {{ d.amount }}</p>
        <button mat-flat-button [disabled]="busy()" (click)="send()">
          {{ busy() ? 'Submitting…' : attempted() ? 'Retry same transfer' : 'Confirm and send' }}
        </button>
        <button mat-button [disabled]="busy() || attempted()" (click)="cancel()">
          Edit details
        </button>
        @if (attempted() && !busy()) {
          <p>
            Retry uses the same request key. Do not create a new transfer if the outcome is
            uncertain.
          </p>
        }
      </section>
    }
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    }`,
})
export class NewTransfer {
  private readonly api = inject(BankingApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly accountError = signal('');
  protected readonly accounts = toSignal(
    this.api.accounts().pipe(
      catchError((e) => {
        this.accountError.set(errorMessage(e));
        return of([]);
      }),
    ),
    { initialValue: [] },
  );
  protected readonly form = inject(FormBuilder).nonNullable.group({
    sender: ['', Validators.required],
    receiver: ['', Validators.required],
    amount: ['', [Validators.required, Validators.pattern(/^\d{1,12}(\.\d{1,2})?$/)]],
  });
  protected readonly draft = signal<TransferRequest | null>(null);
  protected readonly busy = signal(false);
  protected readonly attempted = signal(false);
  protected readonly error = signal('');
  private key = '';
  protected review(): void {
    if (this.form.invalid || this.draft()) return;
    const { sender, receiver, amount } = this.form.getRawValue();
    if (!receiver.trim() || sender === receiver.trim() || Number(amount) <= 0) {
      this.error.set('Enter a different recipient and positive amount.');
      return;
    }
    this.error.set('');
    this.key = crypto.randomUUID();
    this.draft.set({ sender, receiver: receiver.trim(), amount: Number(amount) });
    this.form.disable();
  }
  protected cancel(): void {
    if (!this.attempted()) {
      this.draft.set(null);
      this.form.enable();
    }
  }
  protected send(): void {
    const body = this.draft();
    if (!body || this.busy()) return;
    this.busy.set(true);
    this.attempted.set(true);
    this.error.set('');
    this.api
      .create(body, this.key)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (t) => {
          this.busy.set(false);
          void this.router.navigate(['/transfers', t.id]);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(errorMessage(e));
        },
      });
  }
}
