"use client"

import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { markNotificationAsRead } from "@/app/actions/notification-actions"

interface NotificationItemProps {
  notification: any
}

export function NotificationItem({ notification }: NotificationItemProps) {
  const router = useRouter()

  const handleClick = async () => {
    if (!notification.read) {
      await markNotificationAsRead(notification.id.toString())
    }

    if (notification.link) {
      router.push(notification.link)
    }

    router.refresh()
  }

  return (
    <Card
      className={`cursor-pointer hover:border-primary transition-colors ${!notification.read ? "border-primary/50 bg-primary/5" : ""}`}
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className={`font-semibold ${!notification.read ? "text-primary" : ""}`}>{notification.title}</h3>
              {!notification.read && <div className="h-2 w-2 rounded-full bg-primary" />}
            </div>
            <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {notification.type.replace("_", " ")}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(notification.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
