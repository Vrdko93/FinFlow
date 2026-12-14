import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { App } from './app';
import { AuthService } from './core/auth/auth.service';

describe('App', () => {
  const canTransfer = signal(true);
  beforeEach(async () => {
    canTransfer.set(true);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            authenticated: signal(true),
            username: signal('alice'),
            auditor: signal(false),
            canTransfer,
            error: signal(false),
          },
        },
      ],
    }).compileComponents();
  });
  it('renders customer navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('nav a').length).toBe(4);
  });
  it('hides transfer navigation without permission', () => {
    canTransfer.set(false);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('nav a').length).toBe(2);
  });
});
