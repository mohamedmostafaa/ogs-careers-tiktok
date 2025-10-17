import { notFound, redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { computeMatch } from "@/lib/match"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Sparkles, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { ApplyButton } from "@/components/apply-button"

export default async function ApplyPage({ params }: { params: { id: string } }) {
  const jobId = Number.parseInt(params.id)
  const user = await getSession()

  if (!user || user.role !== "candidate") {
    redirect("/auth/signin")
  }

  if (Number.isNaN(jobId)) {
    notFound()
  }

  // Get job details
  const jobs = await sql`
    SELECT j.*, e.company_name
    FROM jobs j
    JOIN employers e ON j.employer_id = e.id
    WHERE j.id = ${jobId}
  `

  if (jobs.length === 0) {
    notFound()
  }

  const job = jobs[0]

  // Get candidate profile
  const candidates = await sql`
    SELECT * FROM candidates WHERE user_id = ${user.id}
  `

  if (candidates.length === 0) {
    redirect("/candidate/profile")
  }

  const candidate = candidates[0]

  // Check if already applied
  const applications = await sql`
    SELECT id FROM applications 
    WHERE job_id = ${jobId} AND candidate_id = ${candidate.id}
  `

  if (applications.length > 0) {
    redirect(`/jobs/${jobId}`)
  }

  // Compute AI match score
  const matchResult = await computeMatch(
    job.requirements || [],
    candidate.skills || [],
    candidate.resume_text || "",
    job.title,
    job.description,
  )

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Button variant="ghost" asChild className="mb-6">
          <Link href={`/jobs/${jobId}`}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Job
          </Link>
        </Button>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-6 w-6 text-primary" />
              <CardTitle className="text-2xl">AI Match Analysis</CardTitle>
            </div>
            <CardDescription>Our AI has analyzed your profile against this job's requirements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Match Score */}
            <div className="text-center py-6 border rounded-lg bg-muted/50">
              <div className="text-6xl font-bold mb-2">{matchResult.score}%</div>
              <p className="text-muted-foreground">Match Score</p>
              <Progress value={matchResult.score} className="mt-4 max-w-xs mx-auto" />
            </div>

            <Separator />

            {/* Reasoning */}
            <div>
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                AI Analysis
              </h3>
              <p className="text-muted-foreground leading-relaxed">{matchResult.reasoning}</p>
            </div>

            <Separator />

            {/* Strengths */}
            {matchResult.strengths.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Your Strengths
                </h3>
                <ul className="space-y-2">
                  {matchResult.strengths.map((strength, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-green-600 mt-1">✓</span>
                      <span className="text-muted-foreground">{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Gaps */}
            {matchResult.gaps.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2 text-amber-600">
                  <AlertCircle className="h-4 w-4" />
                  Areas to Consider
                </h3>
                <ul className="space-y-2">
                  {matchResult.gaps.map((gap, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-600 mt-1">!</span>
                      <span className="text-muted-foreground">{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Separator />

            {/* Job Details */}
            <div>
              <h3 className="font-semibold mb-3">Applying to:</h3>
              <div className="border rounded-lg p-4 bg-muted/50">
                <h4 className="font-semibold text-lg mb-1">{job.title}</h4>
                <p className="text-sm text-muted-foreground mb-3">{job.company_name}</p>
                <div className="flex flex-wrap gap-2">
                  {job.requirements?.slice(0, 5).map((req: string, i: number) => (
                    <Badge key={i} variant="outline">
                      {req}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <ApplyButton jobId={jobId} matchScore={matchResult.score} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
