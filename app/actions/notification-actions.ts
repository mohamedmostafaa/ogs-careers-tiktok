"use server"

import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function markNotificationAsRead(notificationId: string) {
  try {
    const user = await getSession()
    if (!user) {
      return { success: false, error: "Unauthorized" }
    }

    const notifId = Number.parseInt(notificationId)

    await sql`
      UPDATE notifications 
      SET read = true 
      WHERE id = ${notifId} AND user_id = ${user.id}
    `

    revalidatePath("/notifications")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error marking notification as read:", error)
    return { success: false, error: "Failed to mark notification as read" }
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const user = await getSession()
    if (!user) {
      return { success: false, error: "Unauthorized" }
    }

    await sql`
      UPDATE notifications 
      SET read = true 
      WHERE user_id = ${user.id} AND read = false
    `

    revalidatePath("/notifications")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error marking all notifications as read:", error)
    return { success: false, error: "Failed to mark notifications as read" }
  }
}

export async function getUnreadNotifications() {
  try {
    const user = await getSession()
    if (!user) {
      return { success: false, data: [] }
    }

    const notifications = await sql`
      SELECT * FROM notifications
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 20
    `

    return { success: true, data: notifications }
  } catch (error) {
    console.error("[v0] Error fetching notifications:", error)
    return { success: false, data: [] }
  }
}
