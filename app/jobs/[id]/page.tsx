import { notFound } from "next/navigation"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import type { Job, Employer } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import Link from "next/link"
import { Briefcase, MapPin, DollarSign, Clock, Building2, ArrowLeft } from "lucide-react"
import { JobActions } from "@/components/job-actions"
import { WithdrawApplicationButton } from "@/components/withdraw-application-button"

export default async function JobDetailPage({ params }: { params: { id: string } }) {
  const jobId = Number.parseInt(params.id)
  const user = await getSession()

  if (Number.isNaN(jobId)) {
    notFound()
  }

  // Get job with employer details
  const jobs = await sql`
    SELECT 
      j.*,
      e.company_name,
      e.company_description,
      e.company_logo,
      e.website,
      e.user_id as employer_user_id,
      COUNT(DISTINCT a.id) as application_count
    FROM jobs j
    JOIN employers e ON j.employer_id = e.id
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.id = ${jobId}
    GROUP BY j.id, e.id
  `

  if (jobs.length === 0) {
    notFound()
  }

  const job = jobs[0] as Job & Employer & { application_count: number; employer_user_id: number }

  let hasApplied = false
  let applicationId: number | null = null
  let applicationStatus: string | null = null
  let candidateId = null

  if (user?.role === "candidate") {
    const candidates = await sql`
      SELECT id FROM candidates WHERE user_id = ${user.id}
    `
    candidateId = candidates[0]?.id

    if (candidateId) {
      const applications = await sql`
        SELECT id, status FROM applications 
        WHERE job_id = ${jobId} AND candidate_id = ${candidateId}
      `
      hasApplied = applications.length > 0
      applicationId = applications[0]?.id ?? null
      applicationStatus = applications[0]?.status ?? null
    }
  }

  // Increment view count (only if not the employer viewing their own job)
  if (!user || user.id !== job.employer_user_id) {
    await sql`
      UPDATE jobs SET views = views + 1 WHERE id = ${jobId}
    `
  }

  const isOwner = user?.id === job.employer_user_id

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button variant="ghost" asChild className="mb-6">
          <Link href="/jobs">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Jobs
          </Link>
        </Button>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CardTitle className="text-3xl">{job.title}</CardTitle>
                  <Badge
                    variant={job.status === "active" ? "default" : job.status === "draft" ? "secondary" : "outline"}
                  >
                    {job.status}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-2 text-base">
                  <Building2 className="w-4 h-4" />
                  {job.company_name}
                </CardDescription>
              </div>
              {isOwner && <JobActions jobId={job.id} currentStatus={job.status} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {job.location}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Briefcase className="w-4 h-4" />
                {job.job_type}
              </span>
              {job.salary_range && (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <DollarSign className="w-4 h-4" />
                  {job.salary_range}
                </span>
              )}
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="w-4 h-4" />
                Posted {new Date(job.created_at).toLocaleDateString()}
              </span>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-3">Job Description</h3>
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">{job.description}</p>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-3">Requirements</h3>
              <ul className="space-y-2">
                {job.requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-2 text-muted-foreground">
                    <span className="text-primary mt-1">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {job.company_description && (
              <>
                <Separator />
                <div>
                  <h3 className="text-lg font-semibold mb-3">About {job.company_name}</h3>
                  <p className="text-muted-foreground leading-relaxed">{job.company_description}</p>
                  {job.website && (
                    <a
                      href={job.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-sm mt-2 inline-block"
                    >
                      Visit company website →
                    </a>
                  )}
                </div>
              </>
            )}

            {!isOwner && user?.role === "candidate" && job.status === "active" && (
              <>
                <Separator />
                {hasApplied ? (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground mb-4">You have already applied to this position</p>
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="outline" asChild>
                        <Link href="/candidate/applications">View Applications</Link>
                      </Button>
                      {applicationId !== null && (
                        <WithdrawApplicationButton
                          applicationId={applicationId}
                          disabled={["accepted", "rejected", "withdrawn"].includes(String(applicationStatus).toLowerCase())}
                        />
                      )}
                    </div>
                  </div>
                ) : candidateId ? (
                  <Button size="lg" className="w-full" asChild>
                    <Link href={`/jobs/${job.id}/apply`}>Apply for this Position</Link>
                  </Button>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground mb-2">Complete your profile to apply</p>
                    <Button asChild>
                      <Link href="/candidate/profile">Complete Profile</Link>
                    </Button>
                  </div>
                )}
              </>
            )}

            {isOwner && (
              <>
                <Separator />
                <div className="flex gap-3">
                  <Button asChild variant="outline" className="flex-1 bg-transparent">
                    <Link href={`/jobs/${job.id}/applications`}>View Applications ({job.application_count})</Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1 bg-transparent">
                    <Link href={`/jobs/${job.id}/edit`}>Edit Job</Link>
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
