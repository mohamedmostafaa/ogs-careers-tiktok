import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Briefcase, MapPin, Clock, Eye, Users } from "lucide-react"
import type { Job } from "@/lib/db"

interface JobWithStats extends Job {
  application_count: number
}

interface JobsListProps {
  jobs: JobWithStats[]
}

export function JobsList({ jobs }: JobsListProps) {
  if (jobs.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Briefcase className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No jobs posted yet</h3>
          <p className="text-muted-foreground mb-4">Create your first job posting to start receiving applications</p>
          <Button asChild>
            <Link href="/jobs/new">Post Your First Job</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <Card key={job.id} className="hover:border-primary/50 transition-colors">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CardTitle className="text-xl">{job.title}</CardTitle>
                  <Badge
                    variant={job.status === "active" ? "default" : job.status === "draft" ? "secondary" : "outline"}
                  >
                    {job.status}
                  </Badge>
                </div>
                <CardDescription className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-4 h-4" />
                    {job.job_type}
                  </span>
                  {job.salary_range && <span>{job.salary_range}</span>}
                </CardDescription>
              </div>
              <Button asChild variant="outline">
                <Link href={`/jobs/${job.id}`}>View Details</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{job.description}</p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                {job.application_count} {job.application_count === 1 ? "application" : "applications"}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                {job.views} views
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Posted {new Date(job.created_at).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
