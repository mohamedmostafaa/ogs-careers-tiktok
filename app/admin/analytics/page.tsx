import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Briefcase, TrendingUp, Target } from "lucide-react"
import { BarChartCard } from "@/components/analytics/bar-chart-card"
import { LineChartCard } from "@/components/analytics/line-chart-card"

export default async function AdminAnalyticsPage() {
  const user = await getSession()

  // For demo purposes, allow any logged-in user to view portal analytics
  // In production, you'd check for admin role
  if (!user) {
    redirect("/auth/signin")
  }

  const portalStats = await sql`
    SELECT 
      (SELECT COUNT(*) FROM users WHERE role = 'employer') as total_employers,
      (SELECT COUNT(*) FROM users WHERE role = 'candidate') as total_candidates,
      (SELECT COUNT(*) FROM jobs) as total_jobs,
      (SELECT COUNT(*) FROM applications) as total_applications,
      (SELECT AVG(match_score) FROM applications WHERE match_score IS NOT NULL) as avg_match_score
  `

  const stats = portalStats[0]

  const jobsByType = await sql`
    SELECT 
      job_type,
      COUNT(*) as count
    FROM jobs
    GROUP BY job_type
    ORDER BY count DESC
  `

  const topSkillsDemanded = await sql`
    SELECT 
      skill,
      COUNT(*) as count
    FROM (
      SELECT UNNEST(requirements) as skill
      FROM jobs
      WHERE status = 'active'
    ) skills
    GROUP BY skill
    ORDER BY count DESC
    LIMIT 10
  `

  const userGrowth = await sql`
    SELECT 
      DATE(created_at) as date,
      role,
      COUNT(*) as count
    FROM users
    WHERE created_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(created_at), role
    ORDER BY date ASC
  `

  const conversionStats = await sql`
    SELECT 
      COUNT(DISTINCT j.id) as jobs_with_applications,
      (SELECT COUNT(*) FROM jobs WHERE status = 'active') as total_active_jobs,
      COUNT(DISTINCT a.id) as total_applications,
      COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'accepted') as accepted_applications
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.status = 'active'
  `

  const conversion = conversionStats[0]
  const applicationRate =
    conversion.total_active_jobs > 0
      ? Math.round((conversion.jobs_with_applications / conversion.total_active_jobs) * 100)
      : 0
  const acceptanceRate =
    conversion.total_applications > 0
      ? Math.round((conversion.accepted_applications / conversion.total_applications) * 100)
      : 0

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Portal Analytics</h1>
          <p className="text-muted-foreground">OGS Careers platform-wide insights</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Employers</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_employers || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Candidates</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_candidates || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_jobs || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Applications</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_applications || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Match</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(stats.avg_match_score || 0)}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Conversion Rates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Application Rate</CardTitle>
              <CardDescription>Jobs receiving applications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold mb-2">{applicationRate}%</div>
              <p className="text-sm text-muted-foreground">
                {conversion.jobs_with_applications} of {conversion.total_active_jobs} active jobs have applications
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Acceptance Rate</CardTitle>
              <CardDescription>Applications accepted by employers</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold mb-2">{acceptanceRate}%</div>
              <p className="text-sm text-muted-foreground">
                {conversion.accepted_applications} of {conversion.total_applications} applications accepted
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <BarChartCard
            title="Jobs by Type"
            description="Distribution of job categories"
            data={jobsByType}
            dataKey="count"
            xAxisKey="job_type"
          />

          <LineChartCard
            title="User Growth"
            description="Last 30 days"
            data={userGrowth}
            dataKey="count"
            xAxisKey="date"
            formatXAxis={(value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          />
        </div>

        <BarChartCard
          title="Top Skills in Demand"
          description="Most requested skills across all job postings"
          data={topSkillsDemanded}
          dataKey="count"
          xAxisKey="skill"
          height="h-[400px]"
          xAxisAngle={-45}
        />
      </div>
    </div>
  )
}
