import { notFound, redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"

export const revalidate = 0
export const dynamic = "force-dynamic"

export default async function JobApplicationsRedirectPage({ params }: { params: { id: string } }) {
  const user = await getSession()

  if (!user || user.role !== "employer") {
    redirect("/auth/signin")
  }

  const jobId = Number.parseInt(params.id)
  if (Number.isNaN(jobId)) {
    notFound()
  }

  // Verify the job belongs to this employer
  const rows = await sql`
    SELECT j.id
    FROM jobs j
    JOIN employers e ON j.employer_id = e.id
    WHERE j.id = ${jobId} AND e.user_id = ${user.id}
  `

  if (!rows || rows.length === 0) {
    // Either job not found or not owned by this employer
    redirect("/employer/dashboard")
  }

  // Redirect to canonical employer applications view filtered by this job
  redirect(`/employer/applications?job=${jobId}`)
}