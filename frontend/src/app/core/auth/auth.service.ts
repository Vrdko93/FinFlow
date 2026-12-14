import { Injectable, computed, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { keycloakConfig } from './auth.config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly client = new Keycloak(keycloakConfig);
  private readonly claims = signal<{ name: string; roles: string[]; permissions: string[] } | null>(
    null,
  );
  readonly authenticated = computed(() => this.claims() !== null);
  readonly username = computed(() => this.claims()?.name ?? '');
  readonly auditor = computed(() => this.claims()?.roles.includes('AUDITOR') ?? false);
  readonly canTransfer = computed(
    () => !this.auditor() && (this.claims()?.permissions.includes('transfers:create') ?? false),
  );
  readonly error = signal(false);
  private initialization?: Promise<void>;

  initialize(): Promise<void> {
    return (this.initialization ??= this.start());
  }

  private async start(): Promise<void> {
    this.client.onAuthLogout = () => this.claims.set(null);
    this.client.onAuthRefreshSuccess = () => this.sync();
    this.client.onAuthRefreshError = () => this.clear();
    this.client.onTokenExpired = () => {
      void this.accessToken().catch(() => undefined);
    };
    try {
      await this.client.init({
        onLoad: 'login-required',
        pkceMethod: 'S256',
        checkLoginIframe: false,
      });
      this.sync();
    } catch {
      this.clear();
    }
  }

  private sync(): void {
    const token = this.client.tokenParsed;
    this.claims.set(
      this.client.authenticated && token
        ? {
            name: token['preferred_username'] ?? token.sub ?? 'User',
            roles: token.realm_access?.roles ?? [],
            permissions: token.resource_access?.['finflow-api']?.roles ?? [],
          }
        : null,
    );
    this.error.set(!this.authenticated());
  }

  private clear(): void {
    this.client.clearToken();
    this.claims.set(null);
    this.error.set(true);
  }

  async accessToken(): Promise<string> {
    try {
      if (!this.client.authenticated) throw new Error('Not authenticated');
      await this.client.updateToken(30);
      if (!this.client.token) throw new Error('Missing access token');
      return this.client.token;
    } catch (error) {
      this.clear();
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.client.logout({ redirectUri: window.location.origin });
    } catch {
      this.clear();
    }
  }
}
