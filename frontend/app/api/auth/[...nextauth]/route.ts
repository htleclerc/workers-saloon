import NextAuth from "next-auth"
import { authOptions } from "@/lib/auth/config"

const handler = NextAuth(authOptions)

// @ts-ignore - NextAuth v5 compatibility with Next.js 14 App Router
export { handler as GET, handler as POST }


