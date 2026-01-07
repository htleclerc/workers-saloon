import KeycloakProvider from "next-auth/providers/keycloak"
import { NextAuthOptions } from "next-auth"

export const authOptions: NextAuthOptions = {
  providers: [
    KeycloakProvider({
      clientId: process.env.KEYCLOAK_CLIENT_ID || "workers-frontend",
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET || "",
      issuer: process.env.KEYCLOAK_ISSUER || "http://localhost:8090/realms/workers-saloon",
      profile(profile) {
        return {
          id: profile.sub,
          email: profile.email,
          name: profile.name,
          image: profile.picture,
          roles: profile.realm_access?.roles || [],
          tenantId: profile.tenant_id || profile.groups?.[0]?.replace('tenant:', ''),
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token
        token.refreshToken = account.refresh_token
        token.expiresAt = account.expires_at
      }
      if (profile) {
        token.tenantId = profile.tenant_id || profile.groups?.[0]?.replace('tenant:', '')
        token.roles = profile.realm_access?.roles || []
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.accessToken = token.accessToken as string
        session.user.tenantId = token.tenantId as string
        session.user.roles = token.roles as string[]
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
}


