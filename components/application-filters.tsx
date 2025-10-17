"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface ApplicationFiltersProps {
  jobs: any[]
}

export function ApplicationFilters({ jobs }: ApplicationFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const selectedJob = searchParams.get("job") || "all"
  const selectedStatus = searchParams.get("status") || "all"

  const handleJobChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value !== "all") {
      params.set("job", value)
    } else {
      params.delete("job")
    }
    router.push(`/employer/applications?${params.toString()}`)
  }

  const handleStatusChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value !== "all") {
      params.set("status", value)
    } else {
      params.delete("status")
    }
    router.push(`/employer/applications?${params.toString()}`)
  }

  const handleClear = () => {
    router.push("/employer/applications")
  }

  return (
    <div className="mb-6 p-4 border rounded-lg bg-card">
      <div className="flex gap-4 items-center">
        <Select value={selectedJob} onValueChange={handleJobChange}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="All Jobs" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Jobs</SelectItem>
            {jobs.map((job: any) => (
              <SelectItem key={job.id} value={job.id.toString()}>
                {job.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="reviewed">Reviewed</SelectItem>
            <SelectItem value="shortlisted">Shortlisted</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="withdrawn">Withdrawn</SelectItem>
          </SelectContent>
        </Select>

        {(selectedJob !== "all" || selectedStatus !== "all") && (
          <Button variant="outline" size="sm" onClick={handleClear}>
            <X className="mr-2 h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  )
}
