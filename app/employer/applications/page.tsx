export const revalidate = 0
export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql, query } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, Sparkles } from "lucide-react"
import Link from "next/link"
import { ApplicationFilters } from "@/components/application-filters"

export default async function EmployerApplicationsPage({
  searchParams,
}: {
  // Next.js 15: searchParams is now async; keep backward-compatible typing
  searchParams: any
}) {
  const user = await getSession()

  if (!user || user.role !== "employer") {
    redirect("/auth/signin")
  }

  const employers = await sql`
    SELECT * FROM employers WHERE user_id = ${user.id}
  `

  const employer = employers[0]

  if (!employer) {
    redirect("/employer/profile")
  }

  // Resolve searchParams for Next.js 15 (async) and earlier (sync)
  const sp =
    searchParams && typeof (searchParams as any)?.then === "function"
      ? await (searchParams as Promise<{ job?: string; status?: string }>)
      : ((searchParams as { job?: string; status?: string }) || {})

  console.info("[Employer Applications] searchParams:", sp)

  // Build parameterized query to ensure reliability across drivers
  const conditions: string[] = ["j.employer_id = $1"]
  const params: any[] = [employer.id]

  if (sp?.job) {
    const jobIdFilter = Number.parseInt(sp.job)
    if (!Number.isNaN(jobIdFilter)) {
      conditions.push(`j.id = $${params.length + 1}`)
      params.push(jobIdFilter)
    } else {
      console.warn("[Employer Applications] Ignoring invalid job filter:", sp.job)
    }
  }

  if (sp?.status) {
    const allowedStatuses = new Set([
      "pending",
      "reviewed",
      "shortlisted",
      "accepted",
      "rejected",
    ])
    const statusFilter = sp.status.toLowerCase()
    if (allowedStatuses.has(statusFilter)) {
      conditions.push(`a.status = $${params.length + 1}`)
      params.push(statusFilter)
    } else {
      console.warn("[Employer Applications] Ignoring invalid status filter:", sp.status)
    }
  }

  const text = `
    SELECT 
      a.*, 
      j.title as job_title,
      j.id as job_id,
      c.full_name,
      c.location,
      c.skills,
      COALESCE(a.resume_url, c.resume_url) as resume_url,
      u.email
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN candidates c ON a.candidate_id = c.id
    LEFT JOIN users u ON c.user_id = u.id
    WHERE ${conditions.join(" AND ")}
    ORDER BY a.match_score DESC, a.applied_at DESC
  `

  console.info("[Employer Applications] Employer:", { id: employer.id })
  console.debug("[Employer Applications] Query preview:", text.slice(0, 500))
  // Use sql.query which returns an array of rows with Neon
  let applications: any[] = []
  try {
    applications = ((await sql.query(text, params)) as any[]) || []
  } catch (err: any) {
    const msg = String(err?.message || err)
    console.error("[Employer Applications] Query failed:", msg)
    const fallbackText = `
      SELECT 
        a.*, 
        j.title as job_title,
        j.id as job_id,
        c.full_name,
        c.location,
        c.skills,
        c.resume_url as resume_url,
        u.email
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN candidates c ON a.candidate_id = c.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE ${conditions.join(" AND ")}
      ORDER BY a.match_score DESC, a.applied_at DESC
    `
    console.warn("[Employer Applications] Falling back to candidate resume_url due to schema mismatch")
    applications = ((await sql.query(fallbackText, params)) as any[]) || []
  }
  console.info("[Employer Applications] Applications rows:", applications.length)

  // Get jobs for filter
  const jobs =
    ((await sql.query(
      `SELECT id, title FROM jobs WHERE employer_id = $1 ORDER BY created_at DESC`,
      [employer.id],
    )) as any[]) || []
  console.info("[Employer Applications] Jobs available:", jobs.length)

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Applications</h1>
          <p className="text-muted-foreground">{applications.length} applications • Sorted by AI match score</p>
        </div>

        <ApplicationFilters jobs={jobs} />

        {!Array.isArray(applications) || applications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">No applications found</p>
              <Button asChild variant="outline">
                <Link href="/employer/applications">Clear Filters</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {Array.isArray(applications) && applications.map((app: any) => (
              <Card key={app.id} className="hover:border-primary transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl">{app.full_name}</CardTitle>
                        {typeof app.match_score === "number" ? (
                          <Badge variant="secondary" className="gap-1">
                            <Sparkles className="h-3 w-3" />
                            {app.match_score}% match
                          </Badge>
                        ) : null}
                        <Badge
                          variant={
                            app.status === "accepted"
                              ? "default"
                              : app.status === "rejected"
                                ? "destructive"
                                : "outline"
                          }
                        >
                          {app.status}
                        </Badge>
                      </div>
                      <CardDescription>
                        Applied to {app.job_title} • {new Date(app.applied_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {app.skills?.slice(0, 6).map((skill: string) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    {app.location && <p className="text-sm text-muted-foreground">Location: {app.location}</p>}

                    <div className="flex gap-2">
                      <Button asChild>
                        <Link href={`/employer/applications/${app.id}`}>View Full Profile</Link>
                      </Button>
                      {app.resume_url && (
                        <Button variant="outline" asChild>
                          <a href={app.resume_url} target="_blank" rel="noopener noreferrer">
                            View Resume
                          </a>
                        </Button>
                      )}
                      {app.email && (
                        <Button variant="outline" asChild>
                          <a href={`mailto:${app.email}`}>Email Candidate</a>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
