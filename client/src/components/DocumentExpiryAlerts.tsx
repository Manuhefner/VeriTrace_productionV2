import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Clock,
  FileWarning,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Calendar,
  FileText,
  Globe,
  Bell,
  BellOff,
  Send,
  Loader2,
  Mail,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "sonner";

interface DocumentExpiryAlertsProps {
  compact?: boolean;
}

export default function DocumentExpiryAlerts({ compact = false }: DocumentExpiryAlertsProps) {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<number>>(new Set());

  const { data: stats, isLoading: statsLoading } = trpc.crossBorderDocs.getExpiryStats.useQuery();
  const { data: expiringDocs, isLoading: expiringLoading } = trpc.crossBorderDocs.getExpiring.useQuery({ daysAhead: 30 });
  const { data: expiredDocs, isLoading: expiredLoading } = trpc.crossBorderDocs.getExpired.useQuery();

  const sendDailySummary = trpc.crossBorderDocs.sendDailySummary.useMutation({
    onSuccess: (data) => {
      if (data.sent) {
        toast.success("Daily summary notification sent!", {
          description: `Reported ${data.stats.expired} expired, ${data.stats.expiringSoon} expiring soon`,
        });
      } else {
        toast.info(data.message);
      }
    },
    onError: () => {
      toast.error("Failed to send notification");
    },
  });

  const runAllNotifications = trpc.crossBorderDocs.runAllNotifications.useMutation({
    onSuccess: (data) => {
      toast.success("Notifications processed", {
        description: data.summary,
      });
    },
    onError: () => {
      toast.error("Failed to run notifications");
    },
  });

  const isLoading = statsLoading || expiringLoading || expiredLoading;

  const dismissAlert = (docId: number) => {
    setDismissedAlerts(prev => {
      const newSet = new Set(prev);
      newSet.add(docId);
      return newSet;
    });
    toast.success("Alert dismissed");
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getDaysUntilExpiry = (expiryDate: Date | string) => {
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getDocumentTypeName = (type: string) => {
    return type.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  };

  const getUrgencyColor = (daysUntil: number) => {
    if (daysUntil <= 0) return "bg-red-100 text-red-800 border-red-200";
    if (daysUntil <= 7) return "bg-orange-100 text-orange-800 border-orange-200";
    if (daysUntil <= 14) return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-yellow-100 text-yellow-800 border-yellow-200";
  };

  const totalAlerts = (stats?.expired || 0) + (stats?.expiringSoon || 0) + (stats?.expiringThisMonth || 0);
  const criticalAlerts = (stats?.expired || 0) + (stats?.expiringSoon || 0);

  // Combine and sort documents by urgency
  const allAlertDocs = [
    ...(expiredDocs || []).map(doc => ({ ...doc, isExpired: true })),
    ...(expiringDocs || []).filter(doc => !expiredDocs?.some(e => e.id === doc.id)).map(doc => ({ ...doc, isExpired: false })),
  ].filter(doc => !dismissedAlerts.has(doc.id));

  if (compact) {
    return (
      <Card className={`glass-card border-l-4 ${criticalAlerts > 0 ? 'border-l-red-500' : totalAlerts > 0 ? 'border-l-amber-500' : 'border-l-green-500'}`}>
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  {criticalAlerts > 0 ? (
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                  ) : totalAlerts > 0 ? (
                    <Clock className="h-5 w-5 text-amber-500" />
                  ) : (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  )}
                  Document Expiry Alerts
                </CardTitle>
                <div className="flex items-center gap-2">
                  {totalAlerts > 0 && (
                    <Badge variant="destructive" className="rounded-full">
                      {totalAlerts}
                    </Badge>
                  )}
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-0">
              {renderAlertContent()}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    );
  }

  function renderAlertContent() {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" />
        </div>
      );
    }

    if (totalAlerts === 0) {
      return (
        <div className="text-center py-6">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
          <p className="text-muted-foreground">All documents are up to date!</p>
          <p className="text-sm text-muted-foreground mt-1">
            {stats?.valid || 0} valid documents with no upcoming expirations
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Stats Summary */}
        <div className="grid grid-cols-4 gap-2">
          <div className="text-center p-2 rounded-lg bg-red-50 border border-red-100">
            <p className="text-2xl font-bold text-red-600">{stats?.expired || 0}</p>
            <p className="text-xs text-red-600">Expired</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-orange-50 border border-orange-100">
            <p className="text-2xl font-bold text-orange-600">{stats?.expiringSoon || 0}</p>
            <p className="text-xs text-orange-600">Within 7 days</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-amber-50 border border-amber-100">
            <p className="text-2xl font-bold text-amber-600">{stats?.expiringThisMonth || 0}</p>
            <p className="text-xs text-amber-600">This month</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-green-50 border border-green-100">
            <p className="text-2xl font-bold text-green-600">{stats?.valid || 0}</p>
            <p className="text-xs text-green-600">Valid</p>
          </div>
        </div>

        {/* Notification Actions */}
        <div className="flex gap-2 pt-2 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => sendDailySummary.mutate()}
            disabled={sendDailySummary.isPending}
            className="flex-1"
          >
            {sendDailySummary.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Mail className="h-4 w-4 mr-2" />
            )}
            Send Summary
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => runAllNotifications.mutate()}
            disabled={runAllNotifications.isPending}
            className="flex-1"
          >
            {runAllNotifications.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Send All Alerts
          </Button>
        </div>

        {/* Alert List */}
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {allAlertDocs.slice(0, 10).map((doc) => {
            const daysUntil = doc.expiryDate ? getDaysUntilExpiry(doc.expiryDate) : 0;
            
            return (
              <div
                key={doc.id}
                className={`flex items-start justify-between p-3 rounded-lg border ${getUrgencyColor(daysUntil)}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-full ${daysUntil <= 0 ? 'bg-red-200' : daysUntil <= 7 ? 'bg-orange-200' : 'bg-amber-200'}`}>
                    {daysUntil <= 0 ? (
                      <FileWarning className="h-4 w-4 text-red-700" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-700" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">
                      {getDocumentTypeName(doc.documentType)}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <FileText className="h-3 w-3" />
                      {doc.documentNumber}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {doc.originCountry} → {doc.destinationCountry}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {doc.expiryDate ? formatDate(doc.expiryDate) : 'No expiry'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={daysUntil <= 0 ? 'bg-red-500' : daysUntil <= 7 ? 'bg-orange-500' : 'bg-amber-500'}>
                    {daysUntil <= 0 ? 'EXPIRED' : `${daysUntil}d left`}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => dismissAlert(doc.id)}
                  >
                    <BellOff className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {allAlertDocs.length > 10 && (
          <p className="text-center text-sm text-muted-foreground">
            And {allAlertDocs.length - 10} more documents...
          </p>
        )}
      </div>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader className="bg-gradient-to-r from-amber-50 to-red-50">
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-amber-600" />
          Document Expiry Alerts
          {totalAlerts > 0 && (
            <Badge variant="destructive" className="ml-2">
              {totalAlerts} alerts
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {renderAlertContent()}
      </CardContent>
    </Card>
  );
}
