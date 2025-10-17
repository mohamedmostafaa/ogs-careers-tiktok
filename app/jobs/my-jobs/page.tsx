import { redirect } from "next/navigation"
import { requireRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import type { Job, Employer } from "@/lib/db"
import { JobsList } from "@/components/jobs-list"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Plus } from "lucide-react"

export default async function MyJobsPage() {
  const user = await requireRole("employer")

  // Get employer profile
  const employers = await sql`
    SELECT * FROM employers WHERE user_id = ${user.id}
  `
  const employer = employers[0] as Employer

  if (!employer) {
    redirect("/employer/setup")
  }

  // Get all jobs for this employer
  const jobs = (await sql`
    SELECT 
      j.*,
      COUNT(DISTINCT a.id) as application_count
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = ${employer.id}
    GROUP BY j.id
    ORDER BY j.created_at DESC
  `) as (Job & { application_count: number })[]

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Job Postings</h1>
            <p className="text-muted-foreground">Manage your active and past job listings</p>
          </div>
          <Button asChild>
            <Link href="/jobs/new">
              <Plus className="w-4 h-4 mr-2" />
              Post New Job
            </Link>
          </Button>
        </div>

        <JobsList jobs={jobs} />
      </div>
    </div>
  )
}
