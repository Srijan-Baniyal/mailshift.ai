"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function ExtractionProgress() {
  const [status, setStatus] = useState<{
    entityCount: number;
    totalEmails: number;
    withEmbeddings: number;
    status: 'waiting_for_sync' | 'processing' | 'ready' | 'error';
  } | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check status every 5 seconds
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/knowledge-graph/status');
        const data = await res.json();
        
        if (data.success) {
          setStatus({
            entityCount: data.data.neo4j.entityCount,
            totalEmails: data.data.embeddings.totalEmails,
            withEmbeddings: data.data.embeddings.withEmbeddings,
            status: data.data.status,
          });
          
          // Show notification if processing or has entities
          setShow(data.data.status === 'processing' || data.data.neo4j.entityCount > 0);
        }
      } catch (error) {
        console.error('Failed to check extraction status:', error);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  if (!show || !status) return null;

  const isProcessing = status.status === 'processing';
  const isReady = status.status === 'ready';
  const coverage = status.totalEmails > 0 
    ? Math.round((status.withEmbeddings / status.totalEmails) * 100) 
    : 0;

  return (
    <Card className="fixed bottom-4 right-4 p-4 shadow-lg z-50 max-w-sm bg-background border">
      <div className="flex items-start gap-3">
        {isProcessing && (
          <Loader2 className="h-5 w-5 animate-spin text-blue-500 flex-shrink-0 mt-0.5" />
        )}
        {isReady && (
          <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
        )}
        
        <div className="flex-1 space-y-1">
          <p className="font-semibold text-sm">
            {isProcessing && "Building Knowledge Graph..."}
            {isReady && "Knowledge Graph Ready"}
          </p>
          
          <div className="text-xs text-muted-foreground space-y-1">
            <div>Entities: {status.entityCount.toLocaleString()}</div>
            <div>Embeddings: {status.withEmbeddings} / {status.totalEmails} ({coverage}%)</div>
          </div>
          
          {isProcessing && (
            <div className="mt-2">
              <div className="w-full bg-secondary rounded-full h-1.5">
                <div 
                  className="bg-blue-500 h-1.5 rounded-full transition-all duration-500" 
                  style={{ width: `${coverage}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
