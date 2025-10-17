import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { sql } from "@/lib/db"
import { CandidateProfileWizard } from "@/components/candidate-profile-wizard"

export default async function CandidateProfilePage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/auth/signin")
  }

  if (user.role !== "candidate") {
    redirect("/")
  }

  // Get existing candidate profile
  const rows = await sql.query(`SELECT * FROM candidates WHERE user_id = $1`, [user.id])

  const candidate = rows?.[0] ?? null

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">{candidate ? "Edit Your Profile" : "Complete Your Profile"}</h1>
          <p className="text-muted-foreground">Upload your resume to automatically extract your skills and experience</p>
        </div>

        <CandidateProfileWizard candidate={candidate} />
      </div>
    </div>
  )
}
