import { Component, signal } from '@angular/core';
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
  protected readonly navigation = [
    { label: 'Overview', path: '/dashboard', icon: 'dashboard' },
    { label: 'Accounts', path: '/accounts', icon: 'account_balance_wallet' },
    { label: 'New transfer', path: '/transfers/new', icon: 'swap_horiz' },
    { label: 'Transfer status', path: '/transfers/status', icon: 'receipt_long' },
  ];
}
