"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  RefreshCw, 
  Database, 
  Cloud, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  Mail,
  Settings
} from "lucide-react";
import { toast } from "sonner";

interface SyncStatus {
  syncStatus: string;
  lastSyncAt?: string;
  lastFullSyncAt?: string;
  lastHistoryId?: string;
  totalThreads: number;
  totalMessages: number;
  storageUsedMb: number;
}

interface SyncResponse {
  success: boolean;
  data: {
    threadsProcessed: number;
    messagesProcessed: number;
    errors: string[];
    duration: number;
  };
}

export default function SyncManager() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);

  // Fetch sync status on component mount
  useEffect(() => {
    fetchSyncStatus();
  }, []);

  const fetchSyncStatus = async () => {
    try {
      const response = await fetch('/api/sync/status');
      const data = await response.json();
      
      if (data.success) {
        setSyncStatus(data.data);
      }
    } catch (error) {
      console.error("Error fetching sync status:", error);
    }
  };

  const triggerSync = async (syncType: 'full' | 'incremental' = 'incremental') => {
    setIsSyncing(true);
    setSyncProgress(0);
    
    try {
      const response = await fetch('/api/sync/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          syncType,
          maxThreads: syncType === 'full' ? 1000 : undefined
        }),
      });

      const result: SyncResponse = await response.json();
      
      if (result.success) {
        toast.success(
          `Sync completed! Processed ${result.data.threadsProcessed} threads and ${result.data.messagesProcessed} messages.`
        );
        setSyncProgress(100);
        
        // Refresh sync status
        setTimeout(() => {
          fetchSyncStatus();
          setIsSyncing(false);
          setSyncProgress(0);
        }, 1000);
      } else {
        toast.error(`Sync failed: ${result.data.errors.join(', ')}`);
        setIsSyncing(false);
        setSyncProgress(0);
      }
    } catch (error) {
      console.error("Sync error:", error);
      toast.error("Failed to sync emails");
      setIsSyncing(false);
      setSyncProgress(0);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'syncing':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'syncing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'error':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Sync Status Card */}
      <Card className="shadow-xl bg-gradient-to-br from-card to-card/80">
        <CardHeader className="pb-4 border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold flex items-center gap-3">
              <Database className="h-6 w-6" />
              Email Storage Status
            </CardTitle>
            <Button
              onClick={fetchSyncStatus}
              variant="outline"
              size="sm"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {syncStatus ? (
            <div className="space-y-6">
              {/* Status Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center justify-center mb-2">
                    {getStatusIcon(syncStatus.syncStatus)}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Sync Status</p>
                  <Badge className={`mt-1 ${getStatusColor(syncStatus.syncStatus)}`}>
                    {syncStatus.syncStatus}
                  </Badge>
                </div>
                
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <Mail className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                  <p className="text-sm font-medium text-muted-foreground">Total Threads</p>
                  <p className="text-2xl font-bold">{syncStatus.totalThreads.toLocaleString()}</p>
                </div>
                
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <Database className="h-5 w-5 mx-auto mb-2 text-green-500" />
                  <p className="text-sm font-medium text-muted-foreground">Total Messages</p>
                  <p className="text-2xl font-bold">{syncStatus.totalMessages.toLocaleString()}</p>
                </div>
                
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <Cloud className="h-5 w-5 mx-auto mb-2 text-purple-500" />
                  <p className="text-sm font-medium text-muted-foreground">Storage Used</p>
                  <p className="text-2xl font-bold">{formatBytes(syncStatus.storageUsedMb * 1024 * 1024)}</p>
                </div>
              </div>

              {/* Sync Progress */}
              {isSyncing && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Syncing emails...</span>
                    <span className="text-sm text-muted-foreground">{syncProgress}%</span>
                  </div>
                  <Progress value={syncProgress} className="h-2" />
                </div>
              )}

              {/* Last Sync Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border bg-card/50">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Last Incremental Sync
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(syncStatus.lastSyncAt)}
                  </p>
                </div>
                
                <div className="p-4 rounded-xl border bg-card/50">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Last Full Sync
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(syncStatus.lastFullSyncAt)}
                  </p>
                </div>
              </div>

              {/* Sync Actions */}
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => triggerSync('incremental')}
                  disabled={isSyncing}
                  className="flex-1 min-w-[200px]"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                  Incremental Sync
                </Button>
                
                <Button
                  onClick={() => triggerSync('full')}
                  disabled={isSyncing}
                  variant="outline"
                  className="flex-1 min-w-[200px]"
                >
                  <Database className="h-4 w-4 mr-2" />
                  Full Sync
                </Button>
              </div>

              {/* Sync Info */}
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-3">
                  <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200">
                      How Email Storage Works
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Your emails are stored locally for instant access. Use incremental sync for quick updates 
                      or full sync to refresh all data. Gmail Watch API provides real-time notifications for new emails.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground">Loading sync status...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
