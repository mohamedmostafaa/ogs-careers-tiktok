import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { upsertEmployer } from "@/app/actions/employer-actions"
import { DashboardShell } from "@/components/dashboard-shell"

export default async function EmployerProfilePage() {
  const user = await getSession()
  if (!user) redirect("/auth/signin")
  if (user.role !== "employer") redirect("/")

  const employers = await sql`SELECT * FROM employers WHERE user_id = ${user.id}`
  const employer = employers[0] || null

  async function action(formData: FormData) {
    "use server"
    const result = await upsertEmployer(formData)
    if (result.success) {
      redirect("/employer/dashboard")
    }
  }

  return (
    <DashboardShell role={user.role}>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Employer Profile</CardTitle>
            <CardDescription>Set up your company details to access the dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={action} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="company_name">Company Name *</Label>
                <Input
                  id="company_name"
                  name="company_name"
                  defaultValue={employer?.company_name || ""}
                  placeholder="e.g. TechCorp Inc."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  name="website"
                  type="url"
                  defaultValue={employer?.website || ""}
                  placeholder="https://example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company_description">Company Description</Label>
                <Textarea
                  id="company_description"
                  name="company_description"
                  defaultValue={employer?.company_description || ""}
                  placeholder="Describe your company, mission, and what you do"
                  rows={5}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1">
                  {employer ? "Save Changes" : "Create Profile"}
                </Button>
                <Button type="button" variant="outline" asChild>
                  <a href="/employer/dashboard">Cancel</a>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}