"use server"
import { sql } from "@/lib/db"
import { requireAuth } from "@/lib/auth"

export async function setUserRole(role: "employer" | "candidate") {
  const user = await requireAuth()
  await sql`
    UPDATE users SET role = ${role} WHERE id = ${user.id}
  `
  return { ok: true }
}