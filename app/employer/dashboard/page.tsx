import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Briefcase, Users, Eye, TrendingUp, Plus } from "lucide-react"
import Link from "next/link"
import { DashboardShell } from "@/components/dashboard-shell"

export default async function EmployerDashboardPage() {
  const user = await getSession()

  if (!user || user.role !== "employer") {
    redirect("/auth/signin")
  }

  // Get employer profile
  const employers = await sql`
    SELECT * FROM employers WHERE user_id = ${user.id}
  `

  const employer = employers[0]

  if (!employer) {
    redirect("/employer/profile")
  }

  // Get jobs statistics
  const jobStats = await sql`
    SELECT 
      COUNT(*) as total_jobs,
      COUNT(*) FILTER (WHERE status = 'active') as active_jobs,
      SUM(views) as total_views,
      SUM((SELECT COUNT(*) FROM applications WHERE job_id = jobs.id)) as total_applications
    FROM jobs
    WHERE employer_id = ${employer.id}
  `

  const stats = jobStats[0]

  // Get recent jobs
  const recentJobs = await sql`
    SELECT 
      j.*,
      COUNT(a.id) as application_count,
      AVG(a.match_score) as avg_match_score
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = ${employer.id}
    GROUP BY j.id
    ORDER BY j.created_at DESC
    LIMIT 5
  `

  // Get recent applications
  const recentApplications = await sql`
    SELECT 
      a.*,
      j.title as job_title,
      c.full_name,
      c.location,
      c.skills
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN candidates c ON a.candidate_id = c.id
    WHERE j.employer_id = ${employer.id}
    ORDER BY a.applied_at DESC
    LIMIT 10
  `

  return (
    <DashboardShell role={user.role}>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Employer Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {employer.company_name}</p>
          </div>
          <Button asChild>
            <Link href="/jobs/new">
              <Plus className="mr-2 h-4 w-4" />
              Post New Job
            </Link>
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_jobs || 0}</div>
              <p className="text-xs text-muted-foreground">{stats.active_jobs || 0} active</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_applications || 0}</div>
              <p className="text-xs text-muted-foreground">Across all jobs</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_views || 0}</div>
              <p className="text-xs text-muted-foreground">Job post views</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Match Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {recentApplications.length > 0
                  ? Math.round(
                      recentApplications.reduce((sum: number, app: any) => sum + (app.match_score || 0), 0) /
                        recentApplications.length,
                    )
                  : 0}
                %
              </div>
              <p className="text-xs text-muted-foreground">Recent applications</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Jobs */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Your Jobs</CardTitle>
                  <CardDescription>Recently posted positions</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/jobs/my-jobs">View All</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentJobs.length === 0 ? (
                <div className="text-center py-8">
                  <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No jobs posted yet</p>
                  <Button asChild>
                    <Link href="/jobs/new">Post Your First Job</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentJobs.map((job: any) => (
                    <div key={job.id} className="border rounded-lg p-4 hover:border-primary transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold">{job.title}</h3>
                          <p className="text-sm text-muted-foreground">{job.location}</p>
                        </div>
                        <Badge variant={job.status === "active" ? "default" : "secondary"}>{job.status}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                        <span>{job.application_count} applications</span>
                        <span>{job.views} views</span>
                        {job.avg_match_score && <span>{Math.round(job.avg_match_score)}% avg match</span>}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/jobs/${job.id}`}>View</Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/employer/applications?job=${job.id}`}>Applications</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Applications */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Applications</CardTitle>
                  <CardDescription>Latest candidate applications</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/employer/applications">View All</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentApplications.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No applications yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentApplications.slice(0, 5).map((app: any) => (
                    <div key={app.id} className="border rounded-lg p-4 hover:border-primary transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold">{app.full_name}</h3>
                          <p className="text-sm text-muted-foreground">{app.job_title}</p>
                        </div>
                        <Badge variant="secondary">{app.match_score}% match</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {app.skills?.slice(0, 3).map((skill: string) => (
                          <Badge key={skill} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/employer/applications/${app.id}`}>View Details</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  )
}
