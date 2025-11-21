"use client";

import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  MailOpen,
  Mail,
  Trash2,
  AlertTriangle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useState } from "react";

interface EmailActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  threadId: string;
  activeTab: string;
  onMarkAsRead: () => void;
  onMarkAsUnread: () => void;
  onTrash: () => void;
  onSpam: () => void;
  onRestore: () => void;
  onDelete: () => void;
  hasUnread: boolean;
}

export default function EmailActionSheet({
  open,
  onOpenChange,
  threadId,
  activeTab,
  onMarkAsRead,
  onMarkAsUnread,
  onTrash,
  onSpam,
  onRestore,
  onDelete,
  hasUnread,
}: EmailActionSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh] p-0">
        <DrawerHeader className="p-4 border-b">
          <DrawerTitle>Email Actions</DrawerTitle>
          <DrawerDescription>
            Quick actions for this conversation
          </DrawerDescription>
        </DrawerHeader>
        <div className="p-4 space-y-2">
          {/* Read/Unread Actions */}
          {(activeTab === "inbox" || activeTab === "spam") && (
            <div className="space-y-1">
              {hasUnread ? (
                <Button
                  variant="ghost"
                  className="w-full justify-start h-12 px-4"
                  onClick={onMarkAsRead}
                >
                  <MailOpen className="h-5 w-5 mr-3" />
                  Mark as Read
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="w-full justify-start h-12 px-4"
                  onClick={onMarkAsUnread}
                >
                  <Mail className="h-5 w-5 mr-3" />
                  Mark as Unread
                </Button>
              )}
            </div>
          )}

          {/* Trash Actions */}
          {activeTab === "inbox" && (
            <Button
              variant="destructive"
              className="w-full justify-start h-12 px-4"
              onClick={onTrash}
            >
              <Trash2 className="h-5 w-5 mr-3" />
              Move to Trash
            </Button>
          )}

          {activeTab === "trash" && (
            <div className="space-y-1">
              <Button
                variant="secondary"
                className="w-full justify-start h-12 px-4"
                onClick={onRestore}
              >
                <RotateCcw className="h-5 w-5 mr-3" />
                Restore from Trash
              </Button>
              <Button
                variant="destructive"
                className="w-full justify-start h-12 px-4"
                onClick={onDelete}
              >
                <XCircle className="h-5 w-5 mr-3" />
                Delete Permanently
              </Button>
            </div>
          )}

          {/* Spam Actions */}
          {activeTab === "inbox" && (
            <Button
              variant="outline"
              className="w-full justify-start h-12 px-4 border-destructive"
              onClick={onSpam}
            >
              <AlertTriangle className="h-5 w-5 mr-3" />
              Mark as Spam
            </Button>
          )}

          {activeTab === "spam" && (
            <Button
              variant="secondary"
              className="w-full justify-start h-12 px-4"
              onClick={onSpam}
            >
              <RotateCcw className="h-5 w-5 mr-3" />
              Not Spam
            </Button>
          )}
        </div>
        <DrawerFooter className="pt-2 border-t px-4 pb-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}