"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Briefcase, DollarSign, Clock, Sparkles, Loader2 } from "lucide-react"
import Link from "next/link"
import { applyToJob } from "@/app/actions/application-actions"
import { useRouter } from "next/navigation"

interface JobsGridProps {
  jobs: any[]
  candidate: any
  userId?: string
}

export function JobsGrid({ jobs, candidate, userId }: JobsGridProps) {
  const router = useRouter()
  const [applyingTo, setApplyingTo] = useState<string | null>(null)

  const handleApply = async (jobId: string) => {
    if (!candidate) {
      router.push("/candidate/profile")
      return
    }

    setApplyingTo(jobId)
    try {
      const result = await applyToJob(jobId)
      if (result.success) {
        alert(`Applied successfully! Match Score: ${result.matchScore}%`)
        router.refresh()
      } else {
        alert(result.error || "Failed to apply")
      }
    } catch (error) {
      alert("An error occurred while applying")
    } finally {
      setApplyingTo(null)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {jobs.map((job) => (
        <Card key={job.id} className="hover:border-primary transition-colors flex flex-col">
          <CardHeader>
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <CardTitle className="text-xl mb-1">{job.title}</CardTitle>
                <CardDescription className="font-medium">{job.company_name}</CardDescription>
              </div>
              {candidate && (
                <Badge variant="secondary" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  AI Match
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {job.location}
              </span>
              <span className="flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                {job.job_type}
              </span>
              {job.salary_range && (
                <span className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  {job.salary_range}
                </span>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col">
            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{job.description}</p>

            <div className="flex flex-wrap gap-2 mb-4">
              {job.requirements?.slice(0, 3).map((req: string, i: number) => (
                <Badge key={i} variant="outline">
                  {req}
                </Badge>
              ))}
            </div>

            <div className="mt-auto flex gap-2">
              <Button variant="outline" className="flex-1 bg-transparent" asChild>
                <Link href={`/jobs/${job.id}`}>View Details</Link>
              </Button>

              {candidate && (
                <Button onClick={() => handleApply(job.id)} disabled={applyingTo === job.id} className="flex-1">
                  {applyingTo === job.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Applying...
                    </>
                  ) : (
                    "Apply Now"
                  )}
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Posted {new Date(job.created_at).toLocaleDateString()}</span>
              <span>• {job.application_count} applicants</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
