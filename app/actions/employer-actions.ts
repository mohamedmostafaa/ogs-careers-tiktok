"use server"
import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function upsertEmployer(formData: FormData) {
  const user = await requireRole("employer")
  const company_name = (formData.get("company_name") as string)?.trim()
  const company_description = (formData.get("company_description") as string)?.trim() || null
  const website = (formData.get("website") as string)?.trim() || null

  if (!company_name) {
    return { success: false, error: "Company name is required" }
  }

  const existing = await sql`SELECT id FROM employers WHERE user_id = ${user.id}`

  if (existing.length > 0) {
    await sql`
      UPDATE employers
      SET company_name = ${company_name},
          company_description = ${company_description},
          website = ${website},
          updated_at = NOW()
      WHERE user_id = ${user.id}
    `
  } else {
    await sql`
      INSERT INTO employers (user_id, company_name, company_description, website)
      VALUES (${user.id}, ${company_name}, ${company_description}, ${website})
    `
  }

  revalidatePath("/employer/dashboard")
  return { success: true }
}