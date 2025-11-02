"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Database, 
  Cloud, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle,
  Mail,
  Settings
} from "lucide-react";
import { toast } from "sonner";

/**
 * Example component showing how to integrate the new email storage system
 * This demonstrates the key features and API usage
 */
export default function EmailStorageDemo() {
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Fetch sync status on mount
  useEffect(() => {
    fetchSyncStatus();
  }, []);

  const fetchSyncStatus = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/sync/status');
      const data = await response.json();
      
      if (data.success) {
        setSyncStatus(data.data);
      }
    } catch (error) {
      console.error("Error fetching sync status:", error);
      toast.error("Failed to fetch sync status");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerSync = async (syncType: 'full' | 'incremental' = 'incremental') => {
    setIsSyncing(true);
    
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

      const result = await response.json();
      
      if (result.success) {
        toast.success(
          `Sync completed! Processed ${result.data.threadsProcessed} threads and ${result.data.messagesProcessed} messages.`
        );
        
        // Refresh sync status
        setTimeout(() => {
          fetchSyncStatus();
          setIsSyncing(false);
        }, 1000);
      } else {
        toast.error(`Sync failed: ${result.data.errors.join(', ')}`);
        setIsSyncing(false);
      }
    } catch (error) {
      console.error("Sync error:", error);
      toast.error("Failed to sync emails");
      setIsSyncing(false);
    }
  };

  const setupGmailWatch = async () => {
    try {
      const response = await fetch('/api/gmail-watch/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topicName: `projects/${process.env.NEXT_PUBLIC_GOOGLE_CLOUD_PROJECT_ID}/topics/gmail-notifications`,
          labelIds: ['INBOX', 'SENT', 'UNREAD'],
          labelFilterAction: 'include'
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success("Gmail Watch API configured successfully!");
      } else {
        toast.error(`Failed to setup Gmail Watch: ${result.error}`);
      }
    } catch (error) {
      console.error("Gmail Watch setup error:", error);
      toast.error("Failed to setup Gmail Watch API");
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
      default:
        return <Settings className="h-5 w-5 text-gray-500" />;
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
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-xl bg-gradient-to-br from-card to-card/80">
        <CardHeader>
          <CardTitle className="text-3xl font-bold flex items-center gap-3">
            <Database className="h-8 w-8" />
            Email Storage System
          </CardTitle>
          <p className="text-muted-foreground">
            Comprehensive email storage with Gmail Watch API integration for real-time synchronization.
          </p>
        </CardHeader>
      </Card>

      {/* Sync Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Sync Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground">Loading sync status...</p>
            </div>
          ) : syncStatus ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center justify-center mb-2">
                    {getStatusIcon(syncStatus.syncStatus)}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge className={`mt-1 ${getStatusColor(syncStatus.syncStatus)}`}>
                    {syncStatus.syncStatus}
                  </Badge>
                </div>
                
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <Mail className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                  <p className="text-sm font-medium text-muted-foreground">Threads</p>
                  <p className="text-2xl font-bold">{syncStatus.totalThreads.toLocaleString()}</p>
                </div>
                
                <div className="text-center p-4 rounded-xl bg-muted/50">
                  <Database className="h-5 w-5 mx-auto mb-2 text-green-500" />
                  <p className="text-sm font-medium text-muted-foreground">Messages</p>
                  <p className="text-2xl font-bold">{syncStatus.totalMessages.toLocaleString()}</p>
                </div>
              </div>

              <div className="text-sm text-muted-foreground">
                <p><strong>Last Sync:</strong> {syncStatus.lastSyncAt ? new Date(syncStatus.lastSyncAt).toLocaleString() : 'Never'}</p>
                <p><strong>Last Full Sync:</strong> {syncStatus.lastFullSyncAt ? new Date(syncStatus.lastFullSyncAt).toLocaleString() : 'Never'}</p>
                <p><strong>History ID:</strong> {syncStatus.lastHistoryId || 'Not set'}</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-500" />
              <p className="text-muted-foreground">Failed to load sync status</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              onClick={() => triggerSync('incremental')}
              disabled={isSyncing}
              className="h-20 flex flex-col gap-2"
            >
              <RefreshCw className={`h-6 w-6 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Incremental Sync</span>
              <span className="text-xs opacity-70">Quick update</span>
            </Button>
            
            <Button
              onClick={() => triggerSync('full')}
              disabled={isSyncing}
              variant="outline"
              className="h-20 flex flex-col gap-2"
            >
              <Database className="h-6 w-6" />
              <span>Full Sync</span>
              <span className="text-xs opacity-70">Complete refresh</span>
            </Button>
            
            <Button
              onClick={setupGmailWatch}
              disabled={isSyncing}
              variant="secondary"
              className="h-20 flex flex-col gap-2"
            >
              <Cloud className="h-6 w-6" />
              <span>Setup Watch API</span>
              <span className="text-xs opacity-70">Real-time sync</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Features */}
      <Card>
        <CardHeader>
          <CardTitle>Key Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Database className="h-4 w-4" />
                Database Storage
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Comprehensive email schema with relations</li>
                <li>• Optimized indexes for fast queries</li>
                <li>• Multi-tenant isolation using Clerk</li>
                <li>• JSONB fields for flexible metadata</li>
              </ul>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Cloud className="h-4 w-4" />
                Real-time Sync
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Gmail Watch API integration</li>
                <li>• Google Pub/Sub notifications</li>
                <li>• Incremental sync with History API</li>
                <li>• Background job processing</li>
              </ul>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Sync Engine
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Full and incremental sync modes</li>
                <li>• Progress tracking and error handling</li>
                <li>• Retry logic with exponential backoff</li>
                <li>• User isolation and data consistency</li>
              </ul>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Settings className="h-4 w-4" />
                API Integration
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Stored data with Gmail API fallback</li>
                <li>• Webhook endpoint for notifications</li>
                <li>• Sync management endpoints</li>
                <li>• Health checks and monitoring</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
