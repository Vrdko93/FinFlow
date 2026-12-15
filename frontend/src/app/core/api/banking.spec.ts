import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { BankingApi } from './banking';
describe('BankingApi', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('loads accounts', () => {
    TestBed.inject(BankingApi)
      .accounts()
      .subscribe((rows) => expect(rows).toEqual([]));
    TestBed.inject(HttpTestingController).expectOne('/api/accounts').flush([]);
  });
  it('sends the supplied idempotency key', () => {
    const body = { sender: 'alice', receiver: 'bob', amount: 1000 };
    TestBed.inject(BankingApi).create(body, 'test-key').subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne('/api/transfers');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('Idempotency-Key')).toBe('test-key');
    req.flush({ id: 'test', state: 'PENDING' });
  });
});
