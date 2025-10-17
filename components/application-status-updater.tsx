"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateApplicationStatus } from "@/app/actions/application-actions"

interface ApplicationStatusUpdaterProps {
  applicationId: number
  currentStatus: string
}

export function ApplicationStatusUpdater({ applicationId, currentStatus }: ApplicationStatusUpdaterProps) {
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleStatusChange = async (newStatus: string) => {
    setIsUpdating(true)
    setStatus(newStatus)

    try {
      const result = await updateApplicationStatus(applicationId.toString(), newStatus)
      if (result.success) {
        router.refresh()
      } else {
        alert(result.error || "Failed to update status")
        setStatus(currentStatus)
      }
    } catch (error) {
      alert("An error occurred")
      setStatus(currentStatus)
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Select value={status} onValueChange={handleStatusChange} disabled={isUpdating}>
      <SelectTrigger className="w-[180px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="pending">Pending</SelectItem>
        <SelectItem value="reviewed">Reviewed</SelectItem>
        <SelectItem value="shortlisted">Shortlisted</SelectItem>
        <SelectItem value="accepted">Accepted</SelectItem>
        <SelectItem value="rejected">Rejected</SelectItem>
      </SelectContent>
    </Select>
  )
}
