-- Migration : Système de plans SaaS

-- Table des plans d'abonnement
CREATE TABLE subscription_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'EUR',
    billing_period VARCHAR(20) DEFAULT 'monthly',
    is_active BOOLEAN DEFAULT true,
    is_trial_available BOOLEAN DEFAULT false,
    trial_days INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des fonctionnalités
CREATE TABLE features (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table de liaison plan-fonctionnalité
CREATE TABLE plan_features (
    plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    is_enabled BOOLEAN DEFAULT true,
    limit_value INTEGER,
    limit_period VARCHAR(20),
    metadata JSONB,
    PRIMARY KEY (plan_id, feature_id)
);

CREATE INDEX idx_plan_features_plan ON plan_features(plan_id);
CREATE INDEX idx_features_code ON features(code);

-- Table des abonnements tenant
CREATE TABLE tenant_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'trial', 'past_due')),
    start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP,
    trial_end_date TIMESTAMP,
    cancelled_at TIMESTAMP,
    cancellation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_tenant_subscriptions_active ON tenant_subscriptions(tenant_id) WHERE status = 'active';
CREATE INDEX idx_tenant_subscriptions_tenant_status ON tenant_subscriptions(tenant_id, status);

-- Insertion des plans
INSERT INTO subscription_plans (name, display_name, price, currency, billing_period, is_active, sort_order) VALUES
('free', 'Gratuit', 0.00, 'EUR', 'monthly', true, 1),
('pro', 'Pro', 29.99, 'EUR', 'monthly', true, 2),
('enterprise', 'Sur mesure', 0.00, 'EUR', 'monthly', true, 3);

-- Insertion des fonctionnalités
INSERT INTO features (code, name, description, category) VALUES
('max_workers', 'Workers maximum', 'Nombre maximum de workers', 'limits'),
('max_clients', 'Clients maximum', 'Nombre maximum de clients', 'limits'),
('max_revenus_per_month', 'Revenus maximum par mois', 'Nombre maximum de revenus par mois', 'limits'),
('analytics', 'Analytics', 'Statistiques et analytics avancées', 'functionality'),
('messaging', 'Messagerie', 'Messagerie interne', 'functionality'),
('ratings', 'Notations', 'Système de notations clients', 'functionality'),
('export_data', 'Export données', 'Export des données en CSV/Excel', 'functionality'),
('api_access', 'Accès API', 'Accès à l''API REST', 'functionality'),
('custom_reports', 'Rapports personnalisés', 'Création de rapports personnalisés', 'functionality'),
('priority_support', 'Support prioritaire', 'Support client prioritaire', 'functionality'),
('white_label', 'White label', 'Personnalisation de la marque', 'functionality'),
('multi_location', 'Multi-emplacements', 'Gestion de plusieurs saloons', 'functionality'),
('advanced_permissions', 'Permissions avancées', 'Gestion fine des permissions', 'functionality'),
('ai_marketing', 'Marketing IA', 'Marketing assisté par intelligence artificielle', 'ai'),
('ai_content_generation', 'Génération contenu IA', 'Génération automatique de contenu marketing par IA', 'ai'),
('ai_social_media', 'Réseaux sociaux IA', 'Gestion et optimisation des réseaux sociaux par IA', 'ai'),
('ai_email_campaigns', 'Campagnes email IA', 'Création et optimisation de campagnes email par IA', 'ai'),
('ai_customer_insights', 'Insights clients IA', 'Analyse et insights clients générés par IA', 'ai'),
('prospecting', 'Prospecting', 'Outils de prospection et génération de leads', 'prospecting'),
('lead_generation', 'Génération de leads', 'Génération automatique de leads qualifiés', 'prospecting'),
('contact_discovery', 'Découverte de contacts', 'Découverte automatique de contacts prospects', 'prospecting'),
('prospect_analytics', 'Analytics prospection', 'Analytics et suivi de la prospection', 'prospecting'),
('automated_outreach', 'Prospection automatisée', 'Prospection et prise de contact automatisée', 'prospecting');

-- Plan Gratuit
INSERT INTO plan_features (plan_id, feature_id, is_enabled, limit_value)
SELECT 
    (SELECT id FROM subscription_plans WHERE name = 'free'),
    f.id,
    CASE 
        WHEN f.code IN ('max_workers', 'max_clients') THEN true
        ELSE false
    END,
    CASE 
        WHEN f.code = 'max_workers' THEN 3
        WHEN f.code = 'max_clients' THEN 50
        ELSE NULL
    END
FROM features f;

-- Plan Pro
INSERT INTO plan_features (plan_id, feature_id, is_enabled, limit_value)
SELECT 
    (SELECT id FROM subscription_plans WHERE name = 'pro'),
    f.id,
    CASE 
        WHEN f.code IN ('max_workers', 'max_clients', 'analytics', 'messaging', 
                       'ratings', 'export_data', 'api_access',
                       'ai_marketing', 'ai_content_generation', 'ai_social_media',
                       'ai_email_campaigns', 'ai_customer_insights',
                       'prospecting', 'lead_generation', 'contact_discovery',
                       'prospect_analytics', 'automated_outreach') THEN true
        ELSE false
    END,
    CASE 
        WHEN f.code = 'max_workers' THEN 20
        WHEN f.code = 'max_clients' THEN 1000
        WHEN f.code = 'lead_generation' THEN 100
        WHEN f.code = 'ai_email_campaigns' THEN 10
        ELSE NULL
    END
FROM features f;

-- Plan Enterprise (toutes les fonctionnalités, pas de limite)
INSERT INTO plan_features (plan_id, feature_id, is_enabled, limit_value)
SELECT 
    (SELECT id FROM subscription_plans WHERE name = 'enterprise'),
    f.id,
    true,
    NULL
FROM features f;


