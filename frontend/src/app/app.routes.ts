import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Overview | FinFlow',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'accounts',
    title: 'Accounts | FinFlow',
    loadComponent: () => import('./features/accounts/accounts').then((m) => m.Accounts),
  },
  {
    path: 'accounts/:id/ledger',
    title: 'Ledger | FinFlow',
    loadComponent: () => import('./features/ledger/ledger').then((m) => m.Ledger),
  },
  {
    path: 'transfers/new',
    title: 'New transfer | FinFlow',
    loadComponent: () => import('./features/transfers/new-transfer').then((m) => m.NewTransfer),
  },
  {
    path: 'transfers/status',
    title: 'Transfer status | FinFlow',
    loadComponent: () =>
      import('./features/transfers/transfer-status').then((m) => m.TransferStatus),
  },
  {
    path: 'transfers/:id',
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
