import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from './core/auth/auth.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatButtonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly menuOpen = signal(false);
  protected readonly auth = inject(AuthService);
  protected readonly navigation = computed(() =>
    [
      { label: 'Overview', path: '/dashboard', icon: 'dashboard' },
      { label: 'Accounts', path: '/accounts', icon: 'account_balance_wallet' },
      { label: 'New transfer', path: '/transfers/new', icon: 'swap_horiz' },
      { label: 'Transfer status', path: '/transfers/status', icon: 'receipt_long' },
    ].filter((item) => !item.path.startsWith('/transfers') || this.auth.canTransfer()),
  );

  protected retry(): void {
    window.location.reload();
  }
}
