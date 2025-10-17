"use server"

import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function createJob(formData: FormData) {
  try {
    const user = await requireRole("employer")

    // Get employer profile
    const employers = await sql`
      SELECT id FROM employers WHERE user_id = ${user.id}
    `

    if (employers.length === 0) {
      return { success: false, error: "Employer profile not found" }
    }

    const employerId = (employers[0] as { id: number }).id

    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const requirementsJson = formData.get("requirements") as string
    const requirements = JSON.parse(requirementsJson) as string[]
    const location = formData.get("location") as string
    const salaryRange = formData.get("salary_range") as string
    const jobType = formData.get("job_type") as string
    const status = formData.get("status") as string

    if (!title || !description || requirements.length === 0 || !location || !jobType) {
      return { success: false, error: "Missing required fields" }
    }

    await sql`
      INSERT INTO jobs (
        employer_id, 
        title, 
        description, 
        requirements, 
        location, 
        salary_range, 
        job_type, 
        status
      )
      VALUES (
        ${employerId},
        ${title},
        ${description},
        ${requirements},
        ${location},
        ${salaryRange || null},
        ${jobType},
        ${status}
      )
    `

    revalidatePath("/jobs/my-jobs")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error creating job:", error)
    return { success: false, error: "Failed to create job" }
  }
}

export async function updateJobStatus(jobId: number, status: "active" | "closed" | "draft") {
  try {
    const user = await requireRole("employer")

    // Verify job belongs to this employer
    const jobs = await sql`
      SELECT j.id 
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE j.id = ${jobId} AND e.user_id = ${user.id}
    `

    if (jobs.length === 0) {
      return { success: false, error: "Job not found or unauthorized" }
    }

    await sql`
      UPDATE jobs 
      SET status = ${status}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${jobId}
    `

    revalidatePath("/jobs/my-jobs")
    revalidatePath(`/jobs/${jobId}`)
    return { success: true }
  } catch (error) {
    console.error("[v0] Error updating job status:", error)
    return { success: false, error: "Failed to update job status" }
  }
}

export async function deleteJob(jobId: number) {
  try {
    const user = await requireRole("employer")

    // Verify job belongs to this employer
    const jobs = await sql`
      SELECT j.id 
      FROM jobs j
      JOIN employers e ON j.employer_id = e.id
      WHERE j.id = ${jobId} AND e.user_id = ${user.id}
    `

    if (jobs.length === 0) {
      return { success: false, error: "Job not found or unauthorized" }
    }

    await sql`
      DELETE FROM jobs WHERE id = ${jobId}
    `

    revalidatePath("/jobs/my-jobs")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error deleting job:", error)
    return { success: false, error: "Failed to delete job" }
  }
}
