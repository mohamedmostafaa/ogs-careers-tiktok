import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Eye, Briefcase, Target } from "lucide-react"
import { LineChartCard } from "@/components/analytics/line-chart-card"
import { PieChartCard } from "@/components/analytics/pie-chart-card"
import { BarChartCard } from "@/components/analytics/bar-chart-card"

export default async function EmployerAnalyticsPage() {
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

  const overallStats = await sql`
    SELECT 
      COUNT(DISTINCT j.id) as total_jobs,
      SUM(j.views) as total_views,
      COUNT(DISTINCT a.id) as total_applications,
      AVG(a.match_score) as avg_match_score
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = ${employer.id}
  `

  const stats = overallStats[0]

  const applicationsByStatus = await sql`
    SELECT 
      a.status,
      COUNT(*) as count
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    WHERE j.employer_id = ${employer.id}
    GROUP BY a.status
    ORDER BY count DESC
  `

  const topJobs = await sql`
    SELECT 
      j.title,
      COUNT(a.id) as applications,
      j.views,
      AVG(a.match_score) as avg_match_score
    FROM jobs j
    LEFT JOIN applications a ON j.id = a.job_id
    WHERE j.employer_id = ${employer.id}
    GROUP BY j.id, j.title, j.views
    ORDER BY applications DESC
    LIMIT 5
  `

  const applicationsOverTime = await sql`
    SELECT 
      DATE(a.applied_at) as date,
      COUNT(*) as count
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    WHERE j.employer_id = ${employer.id}
      AND a.applied_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(a.applied_at)
    ORDER BY date ASC
  `

  const topSkills = await sql`
    SELECT 
      skill,
      COUNT(*) as count
    FROM (
      SELECT UNNEST(c.skills) as skill
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN candidates c ON a.candidate_id = c.id
      WHERE j.employer_id = ${employer.id}
    ) skills
    GROUP BY skill
    ORDER BY count DESC
    LIMIT 10
  `

  const matchScoreDistribution = await sql`
    SELECT 
      CASE 
        WHEN match_score >= 80 THEN '80-100%'
        WHEN match_score >= 60 THEN '60-79%'
        WHEN match_score >= 40 THEN '40-59%'
        ELSE '0-39%'
      END as range,
      COUNT(*) as count
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    WHERE j.employer_id = ${employer.id}
      AND a.match_score IS NOT NULL
    GROUP BY range
    ORDER BY range DESC
  `

  const statusColors: Record<string, string> = {
    pending: "hsl(var(--chart-1))",
    reviewed: "hsl(var(--chart-2))",
    shortlisted: "hsl(var(--chart-3))",
    accepted: "hsl(var(--chart-4))",
    rejected: "hsl(var(--chart-5))",
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Insights into your recruitment performance</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs Posted</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_jobs || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_applications || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_views || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Match Score</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(stats.avg_match_score || 0)}%</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <LineChartCard
            title="Applications Over Time"
            description="Last 30 days"
            data={applicationsOverTime}
            dataKey="count"
            xAxisKey="date"
            formatXAxis={(value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          />

          <PieChartCard
            title="Applications by Status"
            description="Current distribution"
            data={applicationsByStatus}
            dataKey="count"
            nameKey="status"
            colors={statusColors}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <BarChartCard
            title="Top Performing Jobs"
            description="By application count"
            data={topJobs}
            dataKey="applications"
            xAxisKey="title"
            layout="vertical"
            yAxisWidth={150}
          />

          <BarChartCard
            title="Match Score Distribution"
            description="Quality of applicants"
            data={matchScoreDistribution}
            dataKey="count"
            xAxisKey="range"
          />
        </div>

        <BarChartCard
          title="Most Common Skills in Applications"
          description="Top 10 skills from candidate profiles"
          data={topSkills}
          dataKey="count"
          xAxisKey="skill"
          height="h-[400px]"
          xAxisAngle={-45}
        />
      </div>
    </div>
  )
}
