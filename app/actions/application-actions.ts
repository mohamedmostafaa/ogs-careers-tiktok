"use server"

import { sql } from "@/lib/db"
import { computeMatch } from "@/lib/match"
import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth"
import { put } from "@vercel/blob"

export async function applyToJob(jobId: string) {
  try {
    const user = await requireRole("candidate")
    const jobIdNum = Number.parseInt(jobId)

    // Resolve candidate by session-bound user_id
    const candidates = await sql`SELECT id, skills, resume_text FROM candidates WHERE user_id = ${user.id}`
    const candidate = candidates[0]
    if (!candidate) {
      return { success: false, error: "Candidate profile not found" }
    }

    // Check if already applied (prevent duplicates)
    const existingApp = await sql`
      SELECT id FROM applications 
      WHERE job_id = ${jobIdNum} AND candidate_id = ${candidate.id}
    `

    if (existingApp.length > 0) {
      return { success: false, error: "You have already applied to this job" }
    }

    // Get job details
    const jobs = await sql`SELECT * FROM jobs WHERE id = ${jobIdNum}`
    const job = jobs[0]

    if (!job) {
      return { success: false, error: "Job not found" }
    }

    // Candidate details already loaded above

    // Compute AI match score
    const matchResult = await computeMatch(
      job.requirements || [],
      candidate.skills || [],
      candidate.resume_text || "",
      job.title,
      job.description,
    )

    // Create application
    await sql`
      INSERT INTO applications 
      (job_id, candidate_id, status, match_score, match_reasoning)
      VALUES (${jobIdNum}, ${candidate.id}, 'pending', ${matchResult.score}, ${matchResult.reasoning})
    `

    // Create notification for employer
    const employers = await sql`SELECT user_id FROM employers WHERE id = ${job.employer_id}`
    if (employers.length > 0) {
      await sql`
        INSERT INTO notifications (user_id, type, title, message, link, read)
        VALUES (
          ${employers[0].user_id},
          'new_application',
          'New Application Received',
          ${`${candidate.full_name ?? "Candidate"} applied to ${job.title}`},
          ${`/employer/applications?job=${jobId}`},
          false
        )
      `
    }

    revalidatePath("/jobs")
    revalidatePath(`/jobs/${jobId}`)
    revalidatePath("/employer/dashboard")
    revalidatePath("/employer/applications")

    return { success: true, matchScore: matchResult.score }
  } catch (error) {
    console.error("[v0] Error applying to job:", error)
    return { success: false, error: "Failed to submit application" }
  }
}

export async function applyToJobWithScore(jobId: string, matchScore: number) {
  try {
    const user = await requireRole("candidate")
    const jobIdNum = Number.parseInt(jobId)
    
    // Resolve candidate by session-bound user_id
    const candidates = await sql`SELECT id, full_name FROM candidates WHERE user_id = ${user.id}`
    const candidate = candidates[0]
    if (!candidate) {
      return { success: false, error: "Candidate profile not found" }
    }

    // Get job for notification
    const jobs = await sql`SELECT * FROM jobs WHERE id = ${jobIdNum}`
    const job = jobs[0]
    if (!job) {
      return { success: false, error: "Job not found" }
    }

    // Prevent duplicate applications
    const existing = await sql`
      SELECT id FROM applications WHERE job_id = ${jobIdNum} AND candidate_id = ${candidate.id}
    `
    if (existing.length > 0) {
      return { success: false, error: "You have already applied to this job" }
    }

    // Create application with pre-computed score
    await sql`
      INSERT INTO applications 
      (job_id, candidate_id, status, match_score)
      VALUES (${jobIdNum}, ${candidate.id}, 'pending', ${matchScore})
    `

    // Create notification for employer
    const employers = await sql`SELECT user_id FROM employers WHERE id = ${job.employer_id}`
    if (employers.length > 0) {
      await sql`
        INSERT INTO notifications (user_id, type, title, message, link, read)
        VALUES (
          ${employers[0].user_id},
          'new_application',
          'New Application Received',
          ${`${candidate.full_name ?? "Candidate"} applied to ${job.title} (${matchScore}% match)`},
          ${`/employer/applications?job=${jobId}`},
          false
        )
      `
    }

    revalidatePath("/jobs")
    revalidatePath(`/jobs/${jobId}`)
    revalidatePath("/candidate/dashboard")
    revalidatePath("/employer/dashboard")
    revalidatePath("/employer/applications")

    return { success: true }
  } catch (error) {
    console.error("[v0] Error applying to job:", error)
    return { success: false, error: "Failed to submit application" }
  }
}

export async function updateApplicationStatus(applicationId: string, status: string) {
  try {
    const user = await requireRole("employer")
    const appIdNum = Number.parseInt(applicationId)

    // Validate status against allowed values
    const allowed = new Set(["pending", "reviewed", "shortlisted", "accepted", "rejected"])
    const normalized = String(status).toLowerCase()
    if (!allowed.has(normalized)) {
      return { success: false, error: "Invalid status" }
    }

    // Ensure this application belongs to a job owned by the employer (user)
    const ownership = await sql`
      SELECT a.id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN employers e ON j.employer_id = e.id
      WHERE a.id = ${appIdNum} AND e.user_id = ${user.id}
    `
    if (ownership.length === 0) {
      return { success: false, error: "Unauthorized" }
    }

    await sql`
      UPDATE applications 
      SET status = ${normalized}, updated_at = NOW() 
      WHERE id = ${appIdNum}
    `

    // Get application details for notification
    const apps = await sql`
      SELECT a.*, j.title, c.user_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN candidates c ON a.candidate_id = c.id
      WHERE a.id = ${appIdNum}
    `

    const app = apps[0]

    if (app) {
      await sql`
        INSERT INTO notifications (user_id, type, title, message, link, read)
        VALUES (
          ${app.user_id},
          'application_update',
          'Application Status Updated',
          ${`Your application for ${app.title} has been ${normalized}`},
          '/candidate/dashboard',
          false
        )
      `
    }

    revalidatePath("/employer/applications")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error updating application status:", error)
    return { success: false, error: "Failed to update status" }
  }
}

export async function withdrawApplication(applicationId: string) {
  try {
    const user = await requireRole("candidate")
    const appIdNum = Number.parseInt(applicationId)

    // Resolve candidate by session-bound user_id
    const candidates = await sql`SELECT id, full_name FROM candidates WHERE user_id = ${user.id}`
    const candidate = candidates[0]
    if (!candidate) {
      return { success: false, error: "Candidate profile not found" }
    }

    // Ensure the application belongs to the candidate and is withdrawable
    const apps = await sql`
      SELECT a.id, a.status, a.job_id, j.title, e.user_id AS employer_user_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN employers e ON j.employer_id = e.id
      WHERE a.id = ${appIdNum} AND a.candidate_id = ${candidate.id}
    `

    const app = apps[0]
    if (!app) {
      return { success: false, error: "Application not found" }
    }

    const nonWithdrawable = new Set(["accepted", "rejected", "withdrawn"]) 
    const currentStatus = String(app.status).toLowerCase()
    if (nonWithdrawable.has(currentStatus)) {
      return { success: false, error: `Cannot withdraw an application that is ${currentStatus}` }
    }

    // Update status to withdrawn
    await sql`
      UPDATE applications 
      SET status = 'withdrawn', updated_at = NOW()
      WHERE id = ${appIdNum}
    `

    // Notify employer
    if (app.employer_user_id) {
      await sql`
        INSERT INTO notifications (user_id, type, title, message, link, read)
        VALUES (
          ${app.employer_user_id},
          'application_update',
          'Application Withdrawn',
          ${`${candidate.full_name ?? "Candidate"} withdrew their application for ${app.title}`},
          ${`/employer/applications`},
          false
        )
      `
    }

    revalidatePath("/candidate/applications")
    revalidatePath("/candidate/dashboard")
    revalidatePath("/employer/applications")
    revalidatePath("/employer/dashboard")
    if (app?.job_id) {
      revalidatePath(`/jobs/${app.job_id}`)
    }

    return { success: true }
  } catch (error) {
    console.error("[v0] Error withdrawing application:", error)
    return { success: false, error: "Failed to withdraw application" }
  }
}

export async function computeMatchForParsedResume(jobId: string, resumeText: string, skills: string[]) {
  try {
    const user = await requireRole("candidate")
    const jobIdNum = Number.parseInt(jobId)

    const jobs = await sql`SELECT * FROM jobs WHERE id = ${jobIdNum}`
    const job = jobs[0]
    if (!job) {
      return { success: false, error: "Job not found" }
    }

    const safeSkills = Array.isArray(skills) ? skills : []
    const text = String(resumeText || "")

    const matchResult = await computeMatch(
      job.requirements || [],
      safeSkills,
      text,
      job.title,
      job.description,
    )

    return { success: true, score: matchResult.score, reasoning: matchResult.reasoning, strengths: matchResult.strengths, gaps: matchResult.gaps }
  } catch (error) {
    console.error("[v0] Error computing match for parsed resume:", error)
    return { success: false, error: "Failed to compute match" }
  }
}

export async function applyWithTailoredResume(
  jobId: string,
  resumeFile: File,
  parsedSkills?: string[],
  resumeText?: string,
) {
  try {
    const user = await requireRole("candidate")
    const jobIdNum = Number.parseInt(jobId)

    const candidates = await sql`SELECT id, full_name, skills, resume_text FROM candidates WHERE user_id = ${user.id}`
    const candidate = candidates[0]
    if (!candidate) {
      return { success: false, error: "Candidate profile not found" }
    }

    // Prevent duplicate applications
    const existing = await sql`
      SELECT id FROM applications WHERE job_id = ${jobIdNum} AND candidate_id = ${candidate.id}
    `
    if (existing.length > 0) {
      return { success: false, error: "You have already applied to this job" }
    }

    const jobs = await sql`SELECT * FROM jobs WHERE id = ${jobIdNum}`
    const job = jobs[0]
    if (!job) {
      return { success: false, error: "Job not found" }
    }

    // Upload tailored resume to blob storage
    const blob = await put(`resumes/applications/${user.id}-${jobIdNum}-${Date.now()}.pdf`, resumeFile, { access: "public" })
    const tailoredResumeUrl = blob.url

    const effectiveSkills = Array.isArray(parsedSkills) && parsedSkills.length > 0 ? parsedSkills : (candidate.skills || [])
    const effectiveText = typeof resumeText === "string" && resumeText.length > 0 ? resumeText : (candidate.resume_text || "")

    const matchResult = await computeMatch(
      job.requirements || [],
      effectiveSkills || [],
      effectiveText || "",
      job.title,
      job.description,
    )

    // Create application with tailored resume stored
    await sql`
      INSERT INTO applications 
      (job_id, candidate_id, status, match_score, match_reasoning, resume_url, resume_text)
      VALUES (${jobIdNum}, ${candidate.id}, 'pending', ${matchResult.score}, ${matchResult.reasoning}, ${tailoredResumeUrl}, ${effectiveText})
    `

    // Notify employer of new application
    const employers = await sql`SELECT user_id FROM employers WHERE id = ${job.employer_id}`
    if (employers.length > 0) {
      await sql`
        INSERT INTO notifications (user_id, type, title, message, link, read)
        VALUES (
          ${employers[0].user_id},
          'new_application',
          'New Application Received',
          ${`${candidate.full_name ?? "Candidate"} applied to ${job.title} (${matchResult.score}% match)`},
          ${`/employer/applications?job=${jobId}`},
          false
        )
      `
    }

    revalidatePath("/jobs")
    revalidatePath(`/jobs/${jobId}`)
    revalidatePath("/candidate/dashboard")
    revalidatePath("/employer/dashboard")
    revalidatePath("/employer/applications")

    return { success: true }
  } catch (error) {
    console.error("[v0] Error applying with tailored resume:", error)
    return { success: false, error: "Failed to submit application" }
  }
}
