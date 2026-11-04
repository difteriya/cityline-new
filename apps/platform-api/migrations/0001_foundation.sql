CREATE TABLE bootstrap_state (id integer PRIMARY KEY CHECK (id = 1), initialized boolean NOT NULL DEFAULT false);
INSERT INTO bootstrap_state(id) VALUES (1);
CREATE TABLE platform_user (
 id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, email_verified boolean NOT NULL DEFAULT false,
 image text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 role text NOT NULL DEFAULT 'customer' CHECK(role IN ('superadmin','customer')),
 active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version > 0),
 CHECK(email = lower(email))
);
CREATE UNIQUE INDEX single_platform_owner ON platform_user(role) WHERE role='superadmin';
CREATE TABLE platform_session (
 id text PRIMARY KEY, expires_at timestamptz NOT NULL, token text NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 ip_address text, user_agent text, user_id text NOT NULL REFERENCES platform_user(id) ON DELETE CASCADE
);
CREATE INDEX session_user_idx ON platform_session(user_id);
CREATE TABLE platform_account (
 id text PRIMARY KEY, account_id text NOT NULL, provider_id text NOT NULL,
 user_id text NOT NULL REFERENCES platform_user(id) ON DELETE CASCADE,
 access_token text, refresh_token text, id_token text, access_token_expires_at timestamptz,
 refresh_token_expires_at timestamptz, scope text, password text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT account_provider_identity UNIQUE(provider_id, account_id)
);
CREATE INDEX account_user_idx ON platform_account(user_id);
CREATE TABLE platform_verification (
 id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX verification_identifier_idx ON platform_verification(identifier);
CREATE TABLE customer (
 id text PRIMARY KEY, display_name text NOT NULL, contacts jsonb NOT NULL DEFAULT '{}',
 cooperation_status text NOT NULL DEFAULT 'active' CHECK(cooperation_status IN ('active','support','ended')),
 active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), version integer NOT NULL DEFAULT 1 CHECK(version > 0)
);
CREATE TABLE project (
 id text PRIMARY KEY, customer_id text NOT NULL REFERENCES customer(id), name text NOT NULL,
 project_status text NOT NULL DEFAULT 'planned' CHECK(project_status IN ('planned','in_progress','review','live','archived')),
 public_url text NOT NULL UNIQUE, cms_url text NOT NULL UNIQUE, installation_id text UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(), version integer NOT NULL DEFAULT 1 CHECK(version > 0),
 CONSTRAINT project_customer_identity UNIQUE(id, customer_id)
);
CREATE INDEX project_customer_order_idx ON project(customer_id, created_at, id);
CREATE TABLE customer_membership (
 user_id text NOT NULL REFERENCES platform_user(id), customer_id text NOT NULL REFERENCES customer(id),
 active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1,
 PRIMARY KEY(user_id,customer_id)
);
CREATE TABLE project_membership (
 user_id text NOT NULL REFERENCES platform_user(id), project_id text NOT NULL, customer_id text NOT NULL,
 active boolean NOT NULL DEFAULT true, PRIMARY KEY(user_id,project_id),
 FOREIGN KEY(user_id,customer_id) REFERENCES customer_membership(user_id,customer_id),
 FOREIGN KEY(project_id,customer_id) REFERENCES project(id,customer_id)
);
CREATE TABLE audit_entry (
 id text PRIMARY KEY, actor_id text, action text NOT NULL, resource_id text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), metadata jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX customer_order_idx ON customer(created_at,id);
CREATE INDEX project_order_idx ON project(created_at,id);
