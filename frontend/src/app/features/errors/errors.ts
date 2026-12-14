import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `<h1>Access denied</h1>
    <p>You do not have permission to view this page.</p>
    <a routerLink="/dashboard">Return to overview</a>`,
})
export class Forbidden {}

@Component({
  imports: [RouterLink],
  template: `<h1>Page not found</h1>
    <p>The requested page does not exist.</p>
    <a routerLink="/dashboard">Return to overview</a>`,
})
export class NotFound {}
