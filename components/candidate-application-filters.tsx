"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

export function CandidateApplicationFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const selectedStatus = searchParams.get("status") || "all"
  const search = searchParams.get("search") || ""

  const updateParams = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value.length > 0 && value !== "all") {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`/candidate/applications?${params.toString()}`)
  }

  const handleStatusChange = (value: string) => {
    updateParams("status", value !== "all" ? value : null)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateParams("search", e.target.value)
  }

  const handleClear = () => {
    router.push("/candidate/applications")
  }

  return (
    <div className="mb-6 p-4 border rounded-lg bg-card">
      <div className="flex flex-wrap gap-4 items-center">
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

        <Input
          placeholder="Search job titles"
          className="w-[300px]"
          value={search}
          onChange={handleSearchChange}
        />

        {(selectedStatus !== "all" || search.length > 0) && (
          <Button variant="outline" size="sm" onClick={handleClear}>
            <X className="mr-2 h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  )
}