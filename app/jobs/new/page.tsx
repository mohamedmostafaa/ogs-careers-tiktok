import { requireRole } from "@/lib/auth"
import { JobPostForm } from "@/components/job-post-form"

export default async function NewJobPage() {
  const user = await requireRole("employer")

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Post a New Job</h1>
          <p className="text-muted-foreground">
            Fill in the details below to create a new job posting. Our AI will help match qualified candidates.
          </p>
        </div>

        <JobPostForm />
      </div>
    </div>
  )
}
