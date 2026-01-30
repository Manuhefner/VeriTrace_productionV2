import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  ArrowLeft, 
  Bell,
  BellOff,
  Smartphone,
  Monitor,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function NotificationSettings() {
  const { user, loading: authLoading } = useAuth();
  const {
    isSupported,
    isSubscribed,
    isLoading: pushLoading,
    permission,
    subscribe,
    unsubscribe,
    showLocalNotification,
  } = usePushNotifications();

  // Queries
  const { data: subscriptions, refetch: refetchSubscriptions } = trpc.pushSubscriptions.getMy.useQuery();
  const { data: unreadCount } = trpc.notifications.getUnreadCount.useQuery();
  const { data: notifications, refetch: refetchNotifications } = trpc.notifications.getMy.useQuery();

  // Mutations
  const updatePreferencesMutation = trpc.pushSubscriptions.updatePreferences.useMutation({
    onSuccess: () => {
      toast.success("Preferences updated");
      refetchSubscriptions();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteSubscriptionMutation = trpc.pushSubscriptions.delete.useMutation({
    onSuccess: () => {
      toast.success("Device removed");
      refetchSubscriptions();
    },
  });

  const markAllReadMutation = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      toast.success("All notifications marked as read");
      refetchNotifications();
    },
  });

  const handleTestNotification = async () => {
    await showLocalNotification("VeriTrace Test", {
      body: "This is a test notification from VeriTrace",
      tag: "test-notification",
    });
  };

  const getDeviceIcon = (deviceName?: string | null) => {
    if (!deviceName) return <Monitor className="h-4 w-4" />;
    const name = deviceName.toLowerCase();
    if (name.includes("iphone") || name.includes("android") || name.includes("mobile")) {
      return <Smartphone className="h-4 w-4" />;
    }
    return <Monitor className="h-4 w-4" />;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    window.location.href = getLoginUrl();
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Bell className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Notification Settings</span>
            </div>
          </div>
          {unreadCount && unreadCount > 0 && (
            <Badge variant="destructive">{unreadCount} unread</Badge>
          )}
        </div>
      </header>

      <div className="container py-6 space-y-6">
        {/* Push Notification Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Push Notifications
            </CardTitle>
            <CardDescription>
              Receive real-time alerts for reorder points, expiration warnings, and pick list assignments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!isSupported ? (
              <div className="flex items-center gap-3 p-4 bg-yellow-500/10 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <div>
                  <p className="font-medium">Push notifications not supported</p>
                  <p className="text-sm text-muted-foreground">
                    Your browser doesn't support push notifications. Try using Chrome, Firefox, or Edge.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isSubscribed ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <BellOff className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="font-medium">
                        {isSubscribed ? "Push notifications enabled" : "Push notifications disabled"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Permission: {permission || "unknown"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={isSubscribed ? "outline" : "default"}
                    onClick={isSubscribed ? unsubscribe : subscribe}
                    disabled={pushLoading}
                  >
                    {pushLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {isSubscribed ? "Disable" : "Enable"}
                  </Button>
                </div>

                {isSubscribed && (
                  <Button variant="outline" onClick={handleTestNotification}>
                    <Bell className="h-4 w-4 mr-2" />
                    Send Test Notification
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Registered Devices */}
        {subscriptions && subscriptions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Registered Devices</CardTitle>
              <CardDescription>
                Manage devices that receive push notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Device</TableHead>
                    <TableHead>Reorder Alerts</TableHead>
                    <TableHead>Expiration Alerts</TableHead>
                    <TableHead>Pick List Alerts</TableHead>
                    <TableHead>System Alerts</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getDeviceIcon(sub.deviceName)}
                          <span>{sub.deviceName || "Unknown Device"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={sub.reorderAlerts ?? true}
                          onCheckedChange={(checked) => 
                            updatePreferencesMutation.mutate({ id: sub.id, reorderAlerts: checked })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={sub.expirationAlerts ?? true}
                          onCheckedChange={(checked) => 
                            updatePreferencesMutation.mutate({ id: sub.id, expirationAlerts: checked })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={sub.pickListAlerts ?? true}
                          onCheckedChange={(checked) => 
                            updatePreferencesMutation.mutate({ id: sub.id, pickListAlerts: checked })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={sub.systemAlerts ?? true}
                          onCheckedChange={(checked) => 
                            updatePreferencesMutation.mutate({ id: sub.id, systemAlerts: checked })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteSubscriptionMutation.mutate({ id: sub.id })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Recent Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Notifications</CardTitle>
                <CardDescription>
                  Your notification history
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => refetchNotifications()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
                {notifications && notifications.length > 0 && (
                  <Button variant="outline" size="sm" onClick={() => markAllReadMutation.mutate()}>
                    Mark All Read
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!notifications || notifications.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 20).map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start gap-3 p-3 rounded-lg ${
                      notification.isRead ? "bg-muted/50" : "bg-muted"
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full mt-2 ${
                      notification.isRead ? "bg-muted-foreground" : "bg-primary"
                    }`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{notification.title}</p>
                        <Badge variant="outline" className="text-xs">
                          {notification.type.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{notification.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notification Types Info */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Types</CardTitle>
            <CardDescription>
              Types of alerts you can receive
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Reorder Alerts</h4>
                <p className="text-sm text-muted-foreground">
                  Get notified when inventory falls below reorder points. Includes priority levels based on days until depletion.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Expiration Alerts</h4>
                <p className="text-sm text-muted-foreground">
                  Receive warnings when honey batches are approaching their expiration date at 30, 14, 7, 3, and 1 day thresholds.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Pick List Alerts</h4>
                <p className="text-sm text-muted-foreground">
                  Get notified when new pick lists are assigned to you or when pick lists require attention.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">System Alerts</h4>
                <p className="text-sm text-muted-foreground">
                  Important system notifications including transfer approvals, verification updates, and general announcements.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
