import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `<h1>Transfer status</h1>
    <p class="subtitle">Track a transfer using its identifier.</p>
    <section class="panel form-panel">
      <mat-form-field appearance="outline"
        ><mat-label>Transfer ID</mat-label
        ><input matInput disabled [value]="transferId() ?? ''" /></mat-form-field
      ><button mat-flat-button disabled>Track transfer</button>
      <p>Status lookup requires an authenticated API connection.</p>
    </section>`,
})
export class TransferStatus {
  protected readonly transferId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
  );
}
