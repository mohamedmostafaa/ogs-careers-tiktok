import { headers as nextHeaders } from "next/headers"
import { sql } from "./db"
import type { User } from "./db"
import { betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { Pool } from "pg"

// Better Auth server instance
export const auth = betterAuth({
  // Use Postgres via pg Pool
  database: new Pool({
    connectionString: process.env.DATABASE_URL,
  }),
  // Enable email+password auth
  emailAndPassword: {
    enabled: true,
  },
  // Required secret for token/cookie encryption
  secret: process.env.BETTER_AUTH_SECRET,
  // Ensure cookies are set correctly in Next server actions
  plugins: [nextCookies()],
})

// Map Better Auth session to local users table, provisioning on first login
export async function getSession(): Promise<User | null> {
  const session = await auth.api.getSession({
    headers: await nextHeaders(),
  })

  if (!session) return null

  const email = session.user.email
  if (!email) return null

  const users = await sql`
    SELECT id, email, role, created_at
    FROM users
    WHERE email = ${email}
  `

  if (users.length > 0) {
    return users[0] as User
  }

  // Auto-provision a corresponding user record for app data layer
  const inserted = await sql`
    INSERT INTO users (email, password_hash, role)
    VALUES (${email}, ${"!managed-by-better-auth"}, ${"candidate"})
    RETURNING id, email, role, created_at
  `

  return (inserted[0] as User) || null
}

export const getCurrentUser = getSession

export async function requireAuth() {
  const user = await getSession()
  if (!user) {
    throw new Error("Unauthorized")
  }
  return user
}

export async function requireRole(role: "employer" | "candidate") {
  const user = await requireAuth()
  if (user.role !== role) {
    throw new Error("Forbidden")
  }
  return user
}
