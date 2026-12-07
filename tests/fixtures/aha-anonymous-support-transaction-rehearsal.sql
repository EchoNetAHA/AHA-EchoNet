-- Disposable PostgreSQL rehearsal only. NOT a migration or ballot service.
-- Assumes proof validation happened outside this fixture. No real credentials.
CREATE SCHEMA synthetic_support;
REVOKE ALL ON SCHEMA synthetic_support FROM PUBLIC;
CREATE TABLE synthetic_support.state (
 proposal text NOT NULL CHECK (proposal IN ('test-a','test-b')),
 marker text NOT NULL CHECK (marker IN ('fixture-a','fixture-b')),
 active boolean NOT NULL DEFAULT false,
 revision integer NOT NULL DEFAULT 0 CHECK (revision BETWEEN 0 AND 1000),
 PRIMARY KEY(proposal,marker)
);
CREATE TABLE synthetic_support.operation (
 proposal text NOT NULL,
 marker text NOT NULL,
 operation_id text NOT NULL,
 desired boolean NOT NULL,
 expected integer NOT NULL,
 PRIMARY KEY(proposal,marker,operation_id),
 FOREIGN KEY(proposal,marker) REFERENCES synthetic_support.state(proposal,marker)
);
REVOKE ALL ON ALL TABLES IN SCHEMA synthetic_support FROM PUBLIC;
CREATE FUNCTION synthetic_support.apply(p text,m text,d boolean,e integer,o text)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE current_revision integer; prior synthetic_support.operation%ROWTYPE;
BEGIN
 IF p IS NULL OR p NOT IN ('test-a','test-b') OR m IS NULL OR m NOT IN ('fixture-a','fixture-b')
 OR d IS NULL OR e IS NULL OR e NOT BETWEEN 0 AND 999 OR o IS NULL OR o !~ '^op-[a-z0-9]{1,24}$' THEN
   RETURN 'invalid';
 END IF;
 -- Serialize every operation on the same proposal/marker, including first insert.
 INSERT INTO synthetic_support.state(proposal,marker) VALUES(p,m) ON CONFLICT DO NOTHING;
 SELECT revision INTO STRICT current_revision FROM synthetic_support.state
 WHERE proposal=p AND marker=m FOR UPDATE;
 SELECT * INTO prior FROM synthetic_support.operation
 WHERE proposal=p AND marker=m AND operation_id=o;
 IF FOUND THEN
   IF prior.desired=d AND prior.expected=e THEN RETURN 'retry'; END IF;
   RETURN 'conflict';
 END IF;
 IF current_revision<>e THEN RETURN 'stale'; END IF;
 UPDATE synthetic_support.state SET active=d, revision=e+1 WHERE proposal=p AND marker=m;
 INSERT INTO synthetic_support.operation VALUES(p,m,o,d,e);
 RETURN 'applied';
END $$;
REVOKE ALL ON FUNCTION synthetic_support.apply(text,text,boolean,integer,text) FROM PUBLIC;
