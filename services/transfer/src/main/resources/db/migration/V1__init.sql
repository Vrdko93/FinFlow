CREATE TABLE transfers(id text PRIMARY KEY, actor text NOT NULL, request_key text NOT NULL, sender text NOT NULL, receiver text NOT NULL, amount numeric(19,2) NOT NULL, state text NOT NULL, UNIQUE(actor,request_key));
CREATE TABLE outbox(id text PRIMARY KEY, topic text NOT NULL, payload text NOT NULL, sent boolean NOT NULL DEFAULT false);
