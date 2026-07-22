-- V1__init.sql: Initial schema for AI Incident Management Platform

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Enums
CREATE TYPE user_role AS ENUM ('ADMIN', 'RESPONDER', 'VIEWER');
CREATE TYPE incident_severity AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');
CREATE TYPE incident_status AS ENUM ('OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED', 'CLOSED');

-- Users
CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        user_role NOT NULL DEFAULT 'RESPONDER',
    avatar_url  VARCHAR(512),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Teams
CREATE TABLE teams (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Team Members
CREATE TABLE team_members (
    team_id     UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (team_id, user_id)
);

-- Incidents
CREATE TABLE incidents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(255) NOT NULL,
    description     TEXT NOT NULL,
    severity        incident_severity NOT NULL DEFAULT 'MEDIUM',
    status          incident_status NOT NULL DEFAULT 'OPEN',
    reporter_id     UUID NOT NULL REFERENCES users(id),
    assignee_id     UUID REFERENCES users(id),
    team_id         UUID REFERENCES teams(id),
    tags            TEXT[],
    affected_services TEXT[],
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMP WITH TIME ZONE
);

-- Comments
CREATE TABLE comments (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    author_id   UUID NOT NULL REFERENCES users(id),
    content     TEXT NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Postmortems
CREATE TABLE postmortems (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id         UUID NOT NULL UNIQUE REFERENCES incidents(id) ON DELETE CASCADE,
    root_cause          TEXT,
    timeline            TEXT,
    impact              TEXT,
    mitigation_steps    TEXT,
    lessons_learned     TEXT,
    action_items        TEXT,
    ai_generated        BOOLEAN NOT NULL DEFAULT FALSE,
    generated_at        TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id   UUID NOT NULL,
    action      VARCHAR(100) NOT NULL,
    old_value   JSONB,
    new_value   JSONB,
    user_id     UUID REFERENCES users(id),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_severity ON incidents(severity);
CREATE INDEX idx_incidents_reporter ON incidents(reporter_id);
CREATE INDEX idx_incidents_assignee ON incidents(assignee_id);
CREATE INDEX idx_incidents_team ON incidents(team_id);
CREATE INDEX idx_incidents_created ON incidents(created_at DESC);
CREATE INDEX idx_comments_incident ON comments(incident_id);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX idx_incidents_title_trgm ON incidents USING gin(title gin_trgm_ops);

-- Seed Data
INSERT INTO users (id, name, email, password, role) VALUES
    ('00000000-0000-0000-0000-000000000001', 'Admin User', 'admin@incident.io',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ADMIN'),
    ('00000000-0000-0000-0000-000000000002', 'Alice Responder', 'alice@incident.io',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'RESPONDER'),
    ('00000000-0000-0000-0000-000000000003', 'Bob Viewer', 'bob@incident.io',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'VIEWER');
-- Password for all seed users: "password123"

INSERT INTO teams (id, name, description) VALUES
    ('00000000-0000-0000-0000-000000000010', 'Platform Team', 'Core platform infrastructure'),
    ('00000000-0000-0000-0000-000000000011', 'Backend Team', 'API and backend services'),
    ('00000000-0000-0000-0000-000000000012', 'Frontend Team', 'UI and frontend services');

INSERT INTO team_members (team_id, user_id) VALUES
    ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001'),
    ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000002'),
    ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000003');

INSERT INTO incidents (id, title, description, severity, status, reporter_id, assignee_id, team_id, tags, affected_services) VALUES
    ('00000000-0000-0000-0000-000000000020',
     'Database connection pool exhausted',
     'Production database connections are maxed out causing 500 errors across all API endpoints. Users cannot login or access their data.',
     'CRITICAL', 'INVESTIGATING',
     '00000000-0000-0000-0000-000000000001',
     '00000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-000000000010',
     ARRAY['database', 'performance', 'production'],
     ARRAY['auth-service', 'user-api', 'payment-api']),
    ('00000000-0000-0000-0000-000000000021',
     'Payment service latency spike',
     'P99 latency for payment processing has increased to 8 seconds. Some transactions are timing out.',
     'HIGH', 'OPEN',
     '00000000-0000-0000-0000-000000000002',
     NULL,
     '00000000-0000-0000-0000-000000000011',
     ARRAY['payments', 'latency'],
     ARRAY['payment-service', 'checkout-api']),
    ('00000000-0000-0000-0000-000000000022',
     'SSL certificate expiry warning',
     'SSL certificate for api.example.com expires in 7 days. Renewal process needs to be initiated.',
     'MEDIUM', 'OPEN',
     '00000000-0000-0000-0000-000000000003',
     NULL,
     '00000000-0000-0000-0000-000000000010',
     ARRAY['ssl', 'security'],
     ARRAY['api-gateway']);
