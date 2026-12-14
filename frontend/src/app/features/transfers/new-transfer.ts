import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `<h1>New transfer</h1>
    <p class="subtitle">Send money between FinFlow accounts.</p>
    <section class="panel form-panel">
      <h2>Transfer details</h2>
      <mat-form-field appearance="outline"
        ><mat-label>Sender account</mat-label
        ><input matInput disabled placeholder="Authentication required"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Recipient account ID</mat-label><input matInput disabled
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Amount</mat-label><input matInput type="number" disabled
      /></mat-form-field>
      <button mat-flat-button disabled>Review transfer</button>
      <p>Transfers are disabled until the API is connected.</p>
    </section>`,
})
export class NewTransfer {}
