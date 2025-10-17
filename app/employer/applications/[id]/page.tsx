import { notFound, redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Mail, Phone, MapPin, FileText, Sparkles, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { ApplicationStatusUpdater } from "@/components/application-status-updater"

export default async function ApplicationDetailPage({
  params,
}: {
  // Next.js 15: params may be async; support both for compatibility
  params: { id: string } | Promise<{ id: string }>
}) {
  const user = await getSession()

  if (!user || user.role !== "employer") {
    redirect("/auth/signin")
  }

  // Resolve params for Next.js 15 (async) and earlier (sync)
  const p =
    params && typeof (params as any)?.then === "function"
      ? await (params as Promise<{ id: string }>)
      : (params as { id: string })

  const appId = Number.parseInt(p.id)

  if (Number.isNaN(appId)) {
    notFound()
  }

  // Get application with full details
  const applications = await sql`
    SELECT 
      a.*,
      j.title as job_title,
      j.description as job_description,
      j.requirements as job_requirements,
      j.employer_id,
      c.full_name,
      c.phone,
      c.location,
      c.resume_text,
      c.skills,
      c.experience_years,
      c.resume_url,
      u.email
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN candidates c ON a.candidate_id = c.id
    JOIN users u ON c.user_id = u.id
    WHERE a.id = ${appId}
  `

  if (applications.length === 0) {
    notFound()
  }

  const app = applications[0]

  // Verify employer owns this job
  const employers = await sql`
    SELECT id FROM employers 
    WHERE user_id = ${user.id} AND id = ${app.employer_id}
  `

  if (employers.length === 0) {
    redirect("/employer/dashboard")
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button variant="ghost" asChild className="mb-6">
          <Link href="/employer/applications">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Applications
          </Link>
        </Button>

        {/* Candidate Header */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <CardTitle className="text-3xl">{app.full_name}</CardTitle>
                  <Badge variant="secondary" className="gap-1">
                    <Sparkles className="h-4 w-4" />
                    {app.match_score}% match
                  </Badge>
                </div>
                <CardDescription className="text-base">Applied to {app.job_title}</CardDescription>
              </div>
              <ApplicationStatusUpdater applicationId={app.id} currentStatus={app.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <a
                href={`mailto:${app.email}`}
                className="flex items-center gap-2 text-muted-foreground hover:text-primary"
              >
                <Mail className="h-4 w-4" />
                {app.email}
              </a>
              {app.phone && (
                <a
                  href={`tel:${app.phone}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-primary"
                >
                  <Phone className="h-4 w-4" />
                  {app.phone}
                </a>
              )}
              {app.location && (
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  {app.location}
                </span>
              )}
            </div>

            {app.resume_url && (
              <Button variant="outline" asChild>
                <a href={app.resume_url} target="_blank" rel="noopener noreferrer">
                  <FileText className="mr-2 h-4 w-4" />
                  Download Resume
                </a>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* AI Match Analysis */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Match Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-4">
              <div className="text-5xl font-bold mb-2">{app.match_score}%</div>
              <p className="text-muted-foreground mb-4">Overall Match Score</p>
              <Progress value={app.match_score} className="max-w-md mx-auto" />
            </div>

            {app.match_reasoning && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">AI Reasoning</h3>
                  <p className="text-muted-foreground leading-relaxed">{app.match_reasoning}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Professional Summary */}
        {app.resume_text && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Professional Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">{app.resume_text}</p>
            </CardContent>
          </Card>
        )}

        {/* Skills */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {app.skills?.map((skill: string) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Experience */}
        {typeof app.experience_years === "number" && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Experience</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">
                {app.experience_years} years of experience
              </p>
            </CardContent>
          </Card>
        )}

        {/* Education */}
        {/* No explicit education field in schema; omit section */}

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button asChild className="flex-1">
              <a href={`mailto:${app.email}`}>
                <Mail className="mr-2 h-4 w-4" />
                Email Candidate
              </a>
            </Button>
            <Button variant="outline" asChild className="flex-1 bg-transparent">
              <Link href={`/jobs/${app.job_id}`}>View Job Posting</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
