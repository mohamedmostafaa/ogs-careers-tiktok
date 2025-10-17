import { notFound, redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { TailoredResumeApply } from "@/components/tailored-resume-apply"

export default async function TailorApplyPage({ params }: { params: { id: string } }) {
  const jobId = Number.parseInt(params.id)
  const user = await getSession()

  if (!user || user.role !== "candidate") {
    redirect("/auth/signin")
  }

  if (Number.isNaN(jobId)) {
    notFound()
  }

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

  // Ensure candidate profile exists (for baseline checks)
  const candidates = await sql`SELECT id FROM candidates WHERE user_id = ${user.id}`
  if (candidates.length === 0) {
    redirect("/candidate/profile")
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Button variant="ghost" asChild className="mb-6">
          <Link href={`/jobs/${jobId}`}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Job
          </Link>
        </Button>

        <TailoredResumeApply
          jobId={jobId}
          jobTitle={job.title}
          companyName={job.company_name}
          requirements={job.requirements || []}
        />
      </div>
    </div>
  )
}