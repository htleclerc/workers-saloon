package com.workerssaloon.subscription;

public enum FeatureCode {
    MAX_WORKERS("max_workers"),
    MAX_CLIENTS("max_clients"),
    MAX_REVENUS_PER_MONTH("max_revenus_per_month"),
    ANALYTICS("analytics"),
    MESSAGING("messaging"),
    RATINGS("ratings"),
    EXPORT_DATA("export_data"),
    API_ACCESS("api_access"),
    CUSTOM_REPORTS("custom_reports"),
    PRIORITY_SUPPORT("priority_support"),
    WHITE_LABEL("white_label"),
    MULTI_LOCATION("multi_location"),
    ADVANCED_PERMISSIONS("advanced_permissions"),
    AI_MARKETING("ai_marketing"),
    AI_CONTENT_GENERATION("ai_content_generation"),
    AI_SOCIAL_MEDIA("ai_social_media"),
    AI_EMAIL_CAMPAIGNS("ai_email_campaigns"),
    AI_CUSTOMER_INSIGHTS("ai_customer_insights"),
    PROSPECTING("prospecting"),
    LEAD_GENERATION("lead_generation"),
    CONTACT_DISCOVERY("contact_discovery"),
    PROSPECT_ANALYTICS("prospect_analytics"),
    AUTOMATED_OUTREACH("automated_outreach");

    private final String code;

    FeatureCode(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}


