import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bell } from "lucide-react"
import Link from "next/link"
import { NotificationItem } from "@/components/notification-item"

export default async function NotificationsPage() {
  const user = await getSession()

  if (!user) {
    redirect("/auth/signin")
  }

  const notifications = await sql`
    SELECT * FROM notifications
    WHERE user_id = ${user.id}
    ORDER BY created_at DESC
  `

  const unreadCount = notifications.filter((n: any) => !n.read).length

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Notifications</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>

        {notifications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">No notifications yet</p>
              <Button asChild>
                <Link href={user.role === "employer" ? "/employer/dashboard" : "/jobs"}>
                  {user.role === "employer" ? "Go to Dashboard" : "Browse Jobs"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification: any) => (
              <NotificationItem key={notification.id} notification={notification} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
