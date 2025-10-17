export const revalidate = 0
export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Sparkles } from "lucide-react"
import { CandidateApplicationFilters } from "../../../components/candidate-application-filters"
import { WithdrawApplicationButton } from "@/components/withdraw-application-button"
import { MatchAnalysisDialog } from "@/components/match-analysis-dialog"

export default async function CandidateApplicationsPage({
  searchParams,
}: {
  // Next.js 15: searchParams may be async; support both
  searchParams: { status?: string; search?: string } | Promise<{ status?: string; search?: string }>
}) {
  const user = await getSession()

  if (!user || user.role !== "candidate") {
    redirect("/auth/signin")
  }

  // Resolve candidate
  const candidates = await sql`SELECT id FROM candidates WHERE user_id = ${user.id}`
  const candidate = candidates[0]
  if (!candidate) {
    redirect("/candidate/profile")
  }

  // Resolve searchParams
  const sp =
    searchParams && typeof (searchParams as any)?.then === "function"
      ? await (searchParams as Promise<{ status?: string; search?: string }>)
      : ((searchParams as { status?: string; search?: string }) || {})

  const conditions: string[] = ["a.candidate_id = $1"]
  const params: any[] = [candidate.id]

  if (sp?.status) {
    const allowedStatuses = new Set(["pending", "reviewed", "shortlisted", "accepted", "rejected", "withdrawn"])
    const statusFilter = sp.status.toLowerCase()
    if (allowedStatuses.has(statusFilter)) {
      conditions.push(`a.status = $${params.length + 1}`)
      params.push(statusFilter)
    }
  }

  if (sp?.search) {
    const search = `%${sp.search}%`
    conditions.push(`j.title ILIKE $${params.length + 1}`)
    params.push(search)
  }

  const text = `
    SELECT 
      a.*, 
      j.title as job_title,
      e.company_name
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN employers e ON j.employer_id = e.id
    WHERE ${conditions.join(" AND ")}
    ORDER BY a.applied_at DESC
  `

  const applications = ((await sql.query(text, params)) as any[]) || []

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">My Applications</h1>
          <p className="text-muted-foreground">{applications.length} applications • Sorted by date</p>
        </div>

        <CandidateApplicationFilters />

        {applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">You have not applied to any jobs yet.</p>
              <Button asChild variant="outline">
                <Link href="/jobs">Browse Jobs</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {applications.map((app: any) => (
              <Card key={app.id} className="hover:border-primary transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl">{app.job_title}</CardTitle>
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
                                : app.status === "withdrawn"
                                  ? "secondary"
                                  : "outline"
                          }
                        >
                          {app.status}
                        </Badge>
                      </div>
                      <CardDescription>
                        {app.company_name} • Applied {new Date(app.applied_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button asChild>
                      <Link href={`/jobs/${app.job_id}`}>View Job</Link>
                    </Button>
                    <MatchAnalysisDialog
                      jobTitle={app.job_title}
                      matchScore={app.match_score}
                      matchReasoning={app.match_reasoning}
                    />
                    <WithdrawApplicationButton
                      applicationId={app.id}
                      disabled={["accepted", "rejected", "withdrawn"].includes(String(app.status).toLowerCase())}
                    />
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