import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

export interface Account {
  id: string;
  owner_name: string;
  currency: string;
  balance: number;
  reserved: number;
}
export interface LedgerEntry {
  movement: string;
  account: string;
  delta: number;
}
export interface TransferRequest {
  sender: string;
  receiver: string;
  amount: number;
}
export interface Transfer extends TransferRequest {
  id: string;
  state: 'PENDING' | 'SCREENING' | 'COMPLETED' | 'FAILED' | 'REVERSED';
}
export function terminal(t: Transfer): boolean {
  return ['COMPLETED', 'FAILED', 'REVERSED'].includes(t.state);
}
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 401:
        return 'Session expired or authentication rejected.';
      case 403:
        return 'You do not have permission for this operation.';
      case 404:
        return 'Record not found or not accessible.';
      case 409:
        return 'Request key already used for different transfer details.';
      case 400:
        return 'Invalid request details.';
    }
  }
  return 'Request could not be confirmed. Check connectivity and retry.';
}
@Injectable({ providedIn: 'root' })
export class BankingApi {
  private readonly http = inject(HttpClient);
  accounts() {
    return this.http.get<Account[]>('/api/accounts');
  }
  ledger(id: string) {
    return this.http.get<LedgerEntry[]>(`/api/accounts/${encodeURIComponent(id)}/ledger`);
  }
  create(body: TransferRequest, key: string) {
    return this.http.post<Transfer>('/api/transfers', body, {
      headers: { 'Idempotency-Key': key },
    });
  }
  transfer(id: string) {
    return this.http.get<Transfer>(`/api/transfers/${encodeURIComponent(id)}`);
  }
}
