CREATE TABLE cms_local_user (
 id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
 email_verified boolean NOT NULL DEFAULT false, image text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 role text NOT NULL DEFAULT 'admin' CHECK (role = 'admin'), active boolean NOT NULL DEFAULT true, auth_epoch integer NOT NULL DEFAULT 1 CHECK (auth_epoch > 0), version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
CREATE TABLE cms_local_session (
 id text PRIMARY KEY, expires_at timestamptz NOT NULL, token text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 ip_address text, user_agent text, user_id text NOT NULL REFERENCES cms_local_user(id) ON DELETE CASCADE,
 auth_epoch integer NOT NULL DEFAULT 1, source text NOT NULL DEFAULT 'local' CHECK (source = 'local')
);
CREATE INDEX cms_session_user ON cms_local_session(user_id);
CREATE TABLE cms_local_account (
 id text PRIMARY KEY, account_id text NOT NULL, provider_id text NOT NULL, user_id text NOT NULL REFERENCES cms_local_user(id) ON DELETE CASCADE,
 access_token text, refresh_token text, id_token text, access_token_expires_at timestamptz, refresh_token_expires_at timestamptz, scope text, password text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(provider_id, account_id)
);
CREATE INDEX cms_account_user ON cms_local_account(user_id);
CREATE TABLE cms_local_verification (
 id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cms_installation (
 singleton integer PRIMARY KEY CHECK (singleton = 1), id text NOT NULL UNIQUE, site_name text NOT NULL,
 default_locale text NOT NULL DEFAULT 'az' CHECK (default_locale = 'az'), enabled_locales jsonb NOT NULL DEFAULT '["az","ru","en"]',
 admin_locale text NOT NULL DEFAULT 'az' CHECK (admin_locale = 'az'), central_catalog_ref text,
 created_at timestamptz NOT NULL DEFAULT now(), version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
CREATE TABLE cms_bootstrap_state (id integer PRIMARY KEY CHECK (id = 1), initialized boolean NOT NULL DEFAULT false);
INSERT INTO cms_bootstrap_state(id, initialized) VALUES (1, false);
CREATE TABLE cms_module_installation (module_id text PRIMARY KEY, installed_version text NOT NULL, installed_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE cms_module_grant (module_id text PRIMARY KEY REFERENCES cms_module_installation(module_id), grant_version integer NOT NULL CHECK (grant_version > 0), accepted_grant_id text NOT NULL);
CREATE TABLE cms_module_activation (module_id text PRIMARY KEY REFERENCES cms_module_installation(module_id), active boolean NOT NULL DEFAULT false);
CREATE TABLE cms_audit (id text PRIMARY KEY, actor_id text, action text NOT NULL, resource_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
