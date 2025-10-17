import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { JobsGrid } from "@/components/jobs-grid"
import { JobFilters } from "@/components/job-filters"
import { Button } from "@/components/ui/button"
import { Briefcase } from "lucide-react"
import Link from "next/link"

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; location?: string; type?: string }>
}) {
  const user = await getCurrentUser()
  const sp = await searchParams

  // Build query based on filters
  let jobsQuery = `
    SELECT j.*, e.company_name,
           (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as application_count
    FROM jobs j
    JOIN employers e ON j.employer_id = e.id
    WHERE j.status = 'active'
  `

  const params: any[] = []
  let paramIndex = 1

  if (sp.search) {
    jobsQuery += ` AND (j.title ILIKE $${paramIndex} OR j.description ILIKE $${paramIndex})`
    params.push(`%${sp.search}%`)
    paramIndex++
  }

  if (sp.location) {
    jobsQuery += ` AND j.location ILIKE $${paramIndex}`
    params.push(`%${sp.location}%`)
    paramIndex++
  }

  if (sp.type) {
    jobsQuery += ` AND j.job_type = $${paramIndex}`
    params.push(sp.type)
    paramIndex++
  }

  jobsQuery += ` ORDER BY j.created_at DESC LIMIT 50`

  const jobs = (await sql.query(jobsQuery, params)) || []

  // Get candidate profile if user is a candidate
  let candidate = null
  if (user?.role === "candidate") {
    const candidateRows = await sql.query(`SELECT * FROM candidates WHERE user_id = $1`, [user.id])
    candidate = candidateRows?.[0] ?? null
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Find Your Next Opportunity</h1>
          <p className="text-muted-foreground">
            {jobs.length} jobs available {candidate && "• AI-powered matching enabled"}
          </p>
        </div>

        <JobFilters />

        {jobs.length === 0 ? (
          <div className="text-center py-12">
            <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">No jobs found matching your criteria</p>
            <Button asChild variant="outline">
              <Link href="/jobs">Clear Filters</Link>
            </Button>
          </div>
        ) : (
          <JobsGrid jobs={jobs} candidate={candidate} userId={user ? String(user.id) : undefined} />
        )}
      </div>
    </div>
  )
}
