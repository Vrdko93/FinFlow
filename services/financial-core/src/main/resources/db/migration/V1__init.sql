CREATE TABLE accounts(id text PRIMARY KEY, owner_id text NOT NULL, owner_name text NOT NULL, currency text NOT NULL, balance numeric(19,2) NOT NULL CHECK(balance>=0), reserved numeric(19,2) NOT NULL DEFAULT 0 CHECK(reserved>=0 AND reserved<=balance));
CREATE TABLE movements(id text PRIMARY KEY, sender text NOT NULL, receiver text NOT NULL, amount numeric(19,2) NOT NULL, actor text NOT NULL, state text NOT NULL);
CREATE TABLE ledger(movement text NOT NULL, account text NOT NULL, delta numeric(19,2) NOT NULL, PRIMARY KEY(movement,account));
INSERT INTO accounts VALUES ('alice','11111111-1111-4111-8111-111111111111','Alice','INR',10000,0),('bob','22222222-2222-4222-8222-222222222222','Bob','INR',2000,0),('smoke','33333333-3333-4333-8333-333333333333','Smoke','INR',10000,0);
INSERT INTO ledger SELECT 'opening-'||id,id,balance FROM accounts UNION ALL SELECT 'opening-'||id,'opening-equity-INR',-balance FROM accounts;
CREATE FUNCTION immutable_ledger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'append only'; END; $$;
CREATE TRIGGER ledger_immutable BEFORE UPDATE OR DELETE ON ledger FOR EACH ROW EXECUTE FUNCTION immutable_ledger();
