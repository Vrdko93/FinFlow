-- Redenominate synthetic development accounts to USD.
-- Preserve numerical balances and historical ledger entries.

UPDATE accounts
SET currency = 'USD'
WHERE currency = 'INR';