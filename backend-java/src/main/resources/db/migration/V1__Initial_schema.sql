-- Migration initiale : Schéma de base de données complet

-- Extension pour UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table des tenants (saloons)
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    settings JSONB
);

CREATE INDEX idx_tenants_slug ON tenants(slug);

-- Table des utilisateurs (synchronisés avec Keycloak)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    keycloak_id VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    image VARCHAR(500),
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    worker_id UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_keycloak_id ON users(keycloak_id);
CREATE INDEX idx_users_email ON users(email);

-- Table de liaison User-Tenant (many-to-many)
CREATE TABLE user_tenants (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, tenant_id)
);

CREATE INDEX idx_user_tenants_user ON user_tenants(user_id);
CREATE INDEX idx_user_tenants_tenant ON user_tenants(tenant_id);

-- Table des workers
CREATE TABLE workers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nom_complet VARCHAR(100) NOT NULL,
    telephone VARCHAR(20),
    email VARCHAR(255),
    sharing_key DECIMAL(5,2) NOT NULL DEFAULT 0.50 CHECK (sharing_key >= 0 AND sharing_key <= 1),
    actif BOOLEAN NOT NULL DEFAULT true,
    notes TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_workers_tenant ON workers(tenant_id);
CREATE INDEX idx_workers_actif ON workers(actif);

-- Table des clients
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nom_complet VARCHAR(100) NOT NULL,
    telephone VARCHAR(20),
    email VARCHAR(255),
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_clients_tenant ON clients(tenant_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_telephone ON clients(telephone);

-- Table des services
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nom VARCHAR(100) NOT NULL,
    description TEXT,
    duree INTEGER NOT NULL,
    prix DECIMAL(10,2) NOT NULL,
    categorie VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_services_tenant ON services(tenant_id);

-- Table des revenus quotidiens
CREATE TABLE revenus_quotidiens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    client_nom VARCHAR(100),
    prix DECIMAL(10,2) NOT NULL,
    semaine VARCHAR(20),
    notes TEXT,
    status VARCHAR(20) DEFAULT 'validee' CHECK (status IN ('en_attente', 'validee', 'rejetee')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    validated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    validated_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_revenus_tenant ON revenus_quotidiens(tenant_id);
CREATE INDEX idx_revenus_date ON revenus_quotidiens(date);
CREATE INDEX idx_revenus_client ON revenus_quotidiens(client_id);
CREATE INDEX idx_revenus_status ON revenus_quotidiens(status);

-- Table de liaison revenu-worker (many-to-many)
CREATE TABLE revenu_workers (
    revenu_id UUID NOT NULL REFERENCES revenus_quotidiens(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    montant_brut DECIMAL(10,2) NOT NULL,
    salaire DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (revenu_id, worker_id)
);

CREATE INDEX idx_revenu_workers_revenu ON revenu_workers(revenu_id);
CREATE INDEX idx_revenu_workers_worker ON revenu_workers(worker_id);

-- Table des catégories de dépenses
CREATE TABLE depense_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, code)
);

CREATE INDEX idx_depense_categories_tenant ON depense_categories(tenant_id);

-- Table des dépenses
CREATE TABLE depenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    categorie_id UUID REFERENCES depense_categories(id) ON DELETE SET NULL,
    categorie_code VARCHAR(50),
    montant DECIMAL(10,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_depenses_tenant ON depenses(tenant_id);
CREATE INDEX idx_depenses_date ON depenses(date);
CREATE INDEX idx_depenses_categorie ON depenses(categorie_id);

-- Table des rendez-vous
CREATE TABLE rendez_vous (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    worker_id UUID REFERENCES workers(id) ON DELETE SET NULL,
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    date TIMESTAMP NOT NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'planifie' CHECK (statut IN ('planifie', 'confirme', 'en_cours', 'termine', 'annule')),
    prix DECIMAL(10,2),
    paye BOOLEAN NOT NULL DEFAULT false,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rendez_vous_tenant ON rendez_vous(tenant_id);
CREATE INDEX idx_rendez_vous_date ON rendez_vous(date);
CREATE INDEX idx_rendez_vous_client ON rendez_vous(client_id);
CREATE INDEX idx_rendez_vous_worker ON rendez_vous(worker_id);

-- Row-Level Security (RLS) pour multi-tenant
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE revenus_quotidiens ENABLE ROW LEVEL SECURITY;
ALTER TABLE depenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE rendez_vous ENABLE ROW LEVEL SECURITY;

-- Policies RLS (seront gérées par l'application via TenantContext)
-- Note: Les policies seront créées dynamiquement ou via application logic


