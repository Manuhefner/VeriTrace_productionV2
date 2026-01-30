import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  Clock, 
  Play, 
  CheckCircle2, 
  XCircle, 
  Calendar,
  Bell,
  BarChart3,
  RefreshCw,
  Timer,
  Loader2,
  Settings,
  Pause,
  AlertTriangle
} from "lucide-react";

export default function ScheduledJobs() {
  const [runningJob, setRunningJob] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<string | null>(null);
  const [newCronExpression, setNewCronExpression] = useState("");
  
  // Cron manager queries
  const { data: cronStatus, refetch: refetchCronStatus } = trpc.cronJobs.getStatus.useQuery();
  const { data: cronHistory, refetch: refetchCronHistory } = trpc.cronJobs.getHistory.useQuery({ limit: 20 });
  
  // Legacy scheduled jobs queries (for backward compatibility)
  const { data: history, refetch: refetchHistory } = trpc.scheduledJobs.getHistory.useQuery({ limit: 20 });
  const { data: stats, refetch: refetchStats } = trpc.scheduledJobs.getStats.useQuery();
  
  // Cron manager mutations
  const toggleJobMutation = trpc.cronJobs.toggle.useMutation({
    onSuccess: (result) => {
      if (result) {
        toast.success(`Job ${result.enabled ? "enabled" : "disabled"}: ${result.name}`);
      }
      refetchCronStatus();
    },
    onError: (error) => {
      toast.error(`Failed to toggle job: ${error.message}`);
    },
  });
  
  const triggerJobMutation = trpc.cronJobs.trigger.useMutation({
    onSuccess: (result) => {
      if (result) {
        toast.success(`Job completed: ${result.details || result.status}`);
      }
      refetchCronStatus();
      refetchCronHistory();
      refetchHistory();
      refetchStats();
      setRunningJob(null);
    },
    onError: (error) => {
      toast.error(`Failed to trigger job: ${error.message}`);
      setRunningJob(null);
    },
  });
  
  const updateScheduleMutation = trpc.cronJobs.updateSchedule.useMutation({
    onSuccess: (result) => {
      if (result) {
        toast.success(`Schedule updated for: ${result.name}`);
      }
      refetchCronStatus();
      setEditingJob(null);
      setNewCronExpression("");
    },
    onError: (error) => {
      toast.error(`Failed to update schedule: ${error.message}`);
    },
  });

  // Legacy mutations for manual runs
  const runDailyCheck = trpc.scheduledJobs.runDailyCheck.useMutation({
    onSuccess: (result) => {
      toast.success(`Daily check completed: ${result.details}`);
      refetchHistory();
      refetchStats();
      setRunningJob(null);
    },
    onError: (error) => {
      toast.error(`Failed to run daily check: ${error.message}`);
      setRunningJob(null);
    },
  });
  
  const runWeeklySummary = trpc.scheduledJobs.runWeeklySummary.useMutation({
    onSuccess: (result) => {
      toast.success(`Weekly summary sent: ${result.details}`);
      refetchHistory();
      refetchStats();
      setRunningJob(null);
    },
    onError: (error) => {
      toast.error(`Failed to run weekly summary: ${error.message}`);
      setRunningJob(null);
    },
  });

  const handleToggleJob = (jobId: string, enabled: boolean) => {
    toggleJobMutation.mutate({ jobId, enabled });
  };

  const handleTriggerJob = (jobId: string) => {
    setRunningJob(jobId);
    triggerJobMutation.mutate({ jobId });
  };

  const handleUpdateSchedule = (jobId: string) => {
    if (!newCronExpression) {
      toast.error("Please enter a cron expression");
      return;
    }
    updateScheduleMutation.mutate({ jobId, cronExpression: newCronExpression });
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatDate = (date: Date | string | null | undefined) => {
    if (!date) return "Never";
    return new Date(date).toLocaleString();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return <Badge className="bg-green-500">Running</Badge>;
      case "stopped":
        return <Badge variant="secondary">Stopped</Badge>;
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getJobIcon = (jobId: string) => {
    switch (jobId) {
      case "daily-expiry-check":
        return <Bell className="h-5 w-5 text-amber-500" />;
      case "weekly-summary":
        return <BarChart3 className="h-5 w-5 text-green-600" />;
      case "critical-expiry-alert":
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Scheduled Jobs</h1>
              <p className="text-sm text-gray-500">Automated notification system with cron scheduling</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={() => {
              refetchCronStatus();
              refetchCronHistory();
              refetchHistory();
              refetchStats();
            }}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </header>

      <main className="container py-8">
        {/* Status Overview */}
        {cronStatus && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card className="glass-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-amber-100">
                    <Clock className="h-6 w-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total Jobs</p>
                    <p className="text-2xl font-bold">{cronStatus.totalJobs}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-green-100">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Running</p>
                    <p className="text-2xl font-bold text-green-600">{cronStatus.runningJobs}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-gray-100">
                    <Pause className="h-6 w-6 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Stopped</p>
                    <p className="text-2xl font-bold text-gray-600">{cronStatus.stoppedJobs}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="cron" className="space-y-6">
          <TabsList className="bg-white/50">
            <TabsTrigger value="cron">Cron Jobs</TabsTrigger>
            <TabsTrigger value="history">Execution History</TabsTrigger>
            <TabsTrigger value="manual">Manual Triggers</TabsTrigger>
          </TabsList>

          {/* Cron Jobs Tab */}
          <TabsContent value="cron" className="space-y-4">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-amber-500" />
                  Automated Cron Jobs
                </CardTitle>
                <CardDescription>
                  These jobs run automatically based on their cron schedule. Toggle to enable/disable.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {cronStatus?.jobs.map((job) => (
                    <div 
                      key={job.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-amber-100 bg-white/50"
                    >
                      <div className="flex items-center gap-4">
                        {getJobIcon(job.id)}
                        <div>
                          <h3 className="font-medium">{job.name}</h3>
                          <p className="text-sm text-gray-500">{job.description}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                            <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                              {job.cronExpression}
                            </span>
                            {job.nextRun && (
                              <span>Next run: {formatDate(job.nextRun)}</span>
                            )}
                            {job.lastRun && (
                              <span>Last run: {formatDate(job.lastRun)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {getStatusBadge(job.status)}
                        
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => {
                                setEditingJob(job.id);
                                setNewCronExpression(job.cronExpression);
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Schedule: {job.name}</DialogTitle>
                              <DialogDescription>
                                Update the cron expression to change when this job runs.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label>Cron Expression</Label>
                                <Input
                                  value={newCronExpression}
                                  onChange={(e) => setNewCronExpression(e.target.value)}
                                  placeholder="0 8 * * *"
                                />
                                <p className="text-xs text-gray-500">
                                  Format: minute hour day-of-month month day-of-week
                                </p>
                              </div>
                              <div className="text-sm text-gray-500">
                                <p className="font-medium mb-2">Common patterns:</p>
                                <ul className="space-y-1">
                                  <li><code className="bg-gray-100 px-1">0 8 * * *</code> - Daily at 8 AM</li>
                                  <li><code className="bg-gray-100 px-1">0 9 * * 1</code> - Monday at 9 AM</li>
                                  <li><code className="bg-gray-100 px-1">0 */6 * * *</code> - Every 6 hours</li>
                                </ul>
                              </div>
                              <Button 
                                onClick={() => handleUpdateSchedule(job.id)}
                                disabled={updateScheduleMutation.isPending}
                              >
                                {updateScheduleMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : null}
                                Update Schedule
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTriggerJob(job.id)}
                          disabled={runningJob === job.id}
                        >
                          {runningJob === job.id ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4 mr-2" />
                          )}
                          Run Now
                        </Button>
                        
                        <Switch
                          checked={job.enabled}
                          onCheckedChange={(checked) => handleToggleJob(job.id, checked)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-4">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-amber-500" />
                  Execution History
                </CardTitle>
                <CardDescription>
                  Recent job executions and their results
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {history && history.length > 0 ? (
                    history.map((entry, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-3 rounded-lg border border-amber-100 bg-white/50"
                      >
                        <div className="flex items-center gap-3">
                          {entry.status === "success" ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )}
                          <div>
                            <p className="font-medium">{entry.jobName}</p>
                            <p className="text-sm text-gray-500">{entry.details}</p>
                          </div>
                        </div>
                        <div className="text-right text-sm">
                          <p className="text-gray-500">{formatDate(entry.executedAt)}</p>
                          <p className="text-gray-400">{formatDuration(entry.duration)}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No execution history yet</p>
                      <p className="text-sm">Run a job to see results here</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Manual Triggers Tab */}
          <TabsContent value="manual" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-amber-500" />
                    Daily Expiry Check
                  </CardTitle>
                  <CardDescription>
                    Check for documents expiring within 30, 14, and 7 days and send notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats && (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded bg-amber-50">
                          <p className="text-2xl font-bold text-amber-600">{stats.totalRuns}</p>
                          <p className="text-xs text-gray-500">Total Runs</p>
                        </div>
                        <div className="p-2 rounded bg-green-50">
                          <p className="text-2xl font-bold text-green-600">{stats.successfulRuns}</p>
                          <p className="text-xs text-gray-500">Successful</p>
                        </div>
                        <div className="p-2 rounded bg-red-50">
                          <p className="text-2xl font-bold text-red-600">{stats.failedRuns}</p>
                          <p className="text-xs text-gray-500">Failed</p>
                        </div>
                      </div>
                    )}
                    <Button
                      className="w-full bg-amber-500 hover:bg-amber-600"
                      onClick={() => {
                        setRunningJob("daily-expiry-check");
                        runDailyCheck.mutate();
                      }}
                      disabled={runningJob === "daily-expiry-check"}
                    >
                      {runningJob === "daily-expiry-check" ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Running...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Run Daily Check Now
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-green-600" />
                    Weekly Summary
                  </CardTitle>
                  <CardDescription>
                    Send a comprehensive weekly compliance summary report
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats && (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded bg-amber-50">
                          <p className="text-2xl font-bold text-amber-600">{stats.totalNotifications}</p>
                          <p className="text-xs text-gray-500">Notifications</p>
                        </div>
                        <div className="p-2 rounded bg-blue-50">
                          <p className="text-2xl font-bold text-blue-600">
                            {stats.successRate.toFixed(0)}%
                          </p>
                          <p className="text-xs text-gray-500">Success Rate</p>
                        </div>
                        <div className="p-2 rounded bg-purple-50">
                          <p className="text-2xl font-bold text-purple-600">
                            {stats.lastDailyCheck ? "Active" : "Idle"}
                          </p>
                          <p className="text-xs text-gray-500">Status</p>
                        </div>
                      </div>
                    )}
                    <Button
                      className="w-full bg-green-600 hover:bg-green-700"
                      onClick={() => {
                        setRunningJob("weekly-summary");
                        runWeeklySummary.mutate();
                      }}
                      disabled={runningJob === "weekly-summary"}
                    >
                      {runningJob === "weekly-summary" ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Send Weekly Summary Now
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
