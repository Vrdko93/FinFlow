import { Routes } from '@angular/router';
import { authGuard, transferGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    title: 'Overview | FinFlow',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    title: 'Accounts | FinFlow',
    loadComponent: () => import('./features/accounts/accounts').then((m) => m.Accounts),
  },
  {
    path: 'accounts/:id/ledger',
    canActivate: [authGuard],
    title: 'Ledger | FinFlow',
    loadComponent: () => import('./features/ledger/ledger').then((m) => m.Ledger),
  },
  {
    path: 'transfers/new',
    canActivate: [transferGuard],
    title: 'New transfer | FinFlow',
    loadComponent: () => import('./features/transfers/new-transfer').then((m) => m.NewTransfer),
  },
  {
    path: 'transfers/status',
    canActivate: [transferGuard],
    title: 'Transfer status | FinFlow',
    loadComponent: () =>
      import('./features/transfers/transfer-status').then((m) => m.TransferStatus),
  },
  {
    path: 'transfers/:id',
    canActivate: [transferGuard],
    title: 'Transfer status | FinFlow',
    loadComponent: () =>
      import('./features/transfers/transfer-status').then((m) => m.TransferStatus),
  },
  {
    path: 'forbidden',
    title: 'Access denied | FinFlow',
    loadComponent: () => import('./features/errors/errors').then((m) => m.Forbidden),
  },
  {
    path: '**',
    title: 'Page not found | FinFlow',
    loadComponent: () => import('./features/errors/errors').then((m) => m.NotFound),
  },
];
