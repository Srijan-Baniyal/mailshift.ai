"use client";

import type React from "react";
import { useState, useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Send,
  Paperclip,
  Save,
  Bold,
  Italic,
  Underline,
  LinkIcon,
  ImageIcon,
  X,
  Plus,
  Minus,
  Clock,
  CheckCircle,
  Eye,
  TrendingUp,
  Users,
  Zap,
  Minimize2,
} from "lucide-react";
import { serializeFiles } from "@/lib/email-schemas";
import { parseEmailRecipients } from "@/lib/sanitize-html";
import { apiClient } from "@/lib/api-client";

interface EmailComposerProps {
  initialData?: {
    to?: string;
    cc?: string;
    bcc?: string;
    subject?: string;
    message?: string;
    draftId?: string;
    threadId?: string;
  };
  onClose?: () => void;
  onSent?: (result: any) => void;
  isOpen?: boolean;
}

export default function EmailComposer({
  initialData,
  onClose,
  onSent,
  isOpen = true,
}: EmailComposerProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(
    initialData?.draftId || null
  );
  const [showInsights, setShowInsights] = useState(false);
  const [sendingAnimation, setSendingAnimation] = useState(false);
  const [sentAnimation, setSentAnimation] = useState(false);
  const [draftSavedAnimation, setDraftSavedAnimation] = useState(false);

  // Form state
  const [to, setTo] = useState(initialData?.to || "");
  const [cc, setCc] = useState(initialData?.cc || "");
  const [bcc, setBcc] = useState(initialData?.bcc || "");
  const [subject, setSubject] = useState(initialData?.subject || "");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCc, setShowCc] = useState(!!initialData?.cc);
  const [showBcc, setShowBcc] = useState(!!initialData?.bcc);

  // Rich text editor
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Image.configure({
        HTMLAttributes: {
          class: "max-w-full h-auto rounded-lg",
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-500 underline",
        },
      }),
    ],
    content: initialData?.message || "",
    onUpdate: () => {
      setHasUnsavedChanges(true);
    },
  });

  const insights = {
    readability: 85,
    sentiment: "Professional",
    estimatedReadTime: "2 min",
    wordCount:
      editor
        ?.getText()
        .split(" ")
        .filter((word) => word.length > 0).length || 0,
    recipients:
      parseEmailRecipients(to).length +
      parseEmailRecipients(cc).length +
      parseEmailRecipients(bcc).length,
    bestTimeToSend: "2:00 PM",
    openRatePrediction: "78%",
  };

  // Auto-save draft functionality
  useEffect(() => {
    if (!hasUnsavedChanges || !editor) return;

    const saveTimeout = setTimeout(() => {
      saveDraft();
    }, 3000);

    return () => clearTimeout(saveTimeout);
  }, [hasUnsavedChanges, to, cc, bcc, subject, editor?.getHTML()]);

  const saveDraft = async () => {
    if (!editor || isSavingDraft) return;

    const messageText = editor.getText();
    if (!to.trim() || !subject.trim() || !messageText.trim()) return;

    try {
      setIsSavingDraft(true);
      setDraftSavedAnimation(true);

      const draftData = {
        to,
        cc: cc || undefined,
        bcc: bcc || undefined,
        subject,
        message: editor.getHTML(),
        attachments: await serializeFiles(attachments),
        id: draftId,
        threadId: initialData?.threadId || null,
        fromEmail: null,
      };

      const response = await apiClient.post("/emails/drafts", draftData);

      if (response.data.success && response.data.data.id !== draftId) {
        setDraftId(response.data.data.id);
      }

      setHasUnsavedChanges(false);
      toast.success("Draft saved");

      setTimeout(() => setDraftSavedAnimation(false), 2000);
    } catch (error) {
      console.error("Error saving draft:", error);
      toast.error("Failed to save draft");
      setDraftSavedAnimation(false);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSend = async () => {
    if (!editor) return;

    // Validate recipients
    const toRecipients = parseEmailRecipients(to);
    if (toRecipients.length === 0) {
      toast.error("Please enter at least one recipient");
      return;
    }

    if (!subject.trim()) {
      toast.error("Please enter a subject");
      return;
    }

    const messageText = editor.getText();
    if (!messageText.trim()) {
      toast.error("Please enter a message");
      return;
    }

    try {
      setIsLoading(true);
      setSendingAnimation(true);

      // Save draft first if there are unsaved changes
      if (hasUnsavedChanges) {
        await saveDraft();
      }

      const emailData = {
        to: toRecipients,
        cc: cc ? parseEmailRecipients(cc) : undefined,
        bcc: bcc ? parseEmailRecipients(bcc) : undefined,
        subject,
        message: editor.getHTML(),
        attachments: await serializeFiles(attachments),
        draftId: draftId || undefined,
        threadId: initialData?.threadId || undefined,
      };

      const response = await apiClient.post("/emails/send", emailData);

      if (response.data.success) {
        setSendingAnimation(false);
        setSentAnimation(true);
        toast.success("Email sent successfully");

        setTimeout(() => {
          setTo("");
          setCc("");
          setBcc("");
          setSubject("");
          setAttachments([]);
          editor.commands.clearContent();
          setHasUnsavedChanges(false);
          setDraftId(null);
          setSentAnimation(false);

          if (onSent) {
            onSent(response.data.data);
          }

          if (onClose) {
            onClose();
          }
        }, 2000);
      } else {
        setSendingAnimation(false);
        toast.error(response.data.error || "Failed to send email");
      }
    } catch (error) {
      console.error("Error sending email:", error);
      setSendingAnimation(false);
      toast.error("Failed to send email");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files || []);
      const totalSize = [...attachments, ...files].reduce(
        (sum, file) => sum + file.size,
        0
      );

      // 25MB limit
      if (totalSize > 25 * 1024 * 1024) {
        toast.error("Total attachment size cannot exceed 25MB");
        return;
      }

      setAttachments((prev) => [...prev, ...files]);
      setHasUnsavedChanges(true);
    },
    [attachments]
  );

  const removeAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
    setHasUnsavedChanges(true);
  }, []);

  const insertImage = useCallback(() => {
    const url = window.prompt("Enter image URL:");
    if (url && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  }, [editor]);

  const insertLink = useCallback(() => {
    const url = window.prompt("Enter URL:");
    if (url && editor) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  if (!editor || !isOpen) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in-0 duration-300">
        <div className="h-full w-full flex items-center justify-center p-4">
          <div className="w-full h-full max-w-7xl bg-background rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 duration-500 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b bg-card">
              <div className="flex items-center gap-4">
                <h1 className="text-2xl font-bold text-foreground">
                  Compose Email
                </h1>
                {draftSavedAnimation && (
                  <div className="flex items-center gap-2 text-green-600 animate-in slide-in-from-left-2 duration-300">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Draft saved</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant={showInsights ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowInsights(!showInsights)}
                  className="transition-all duration-200"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Insights
                </Button>

                <Button variant="ghost" size="sm" onClick={onClose}>
                  <Minimize2 className="w-4 h-4 mr-2" />
                  Minimize
                </Button>

                <Button variant="ghost" size="sm" onClick={onClose}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 flex flex-col p-6 overflow-y-auto">
                {(sendingAnimation || sentAnimation) && (
                  <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-10 flex items-center justify-center">
                    <div className="text-center space-y-4">
                      {sendingAnimation && (
                        <div className="animate-pulse">
                          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary flex items-center justify-center animate-spin">
                            <Send className="w-8 h-8 text-primary-foreground" />
                          </div>
                          <h3 className="text-xl font-semibold">
                            Sending your email...
                          </h3>
                          <p className="text-muted-foreground">
                            Delivering to {insights.recipients} recipient
                            {insights.recipients !== 1 ? "s" : ""}
                          </p>
                        </div>
                      )}

                      {sentAnimation && (
                        <div className="animate-in zoom-in-50 duration-500">
                          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-600 flex items-center justify-center">
                            <CheckCircle className="w-8 h-8 text-white" />
                          </div>
                          <h3 className="text-xl font-semibold text-green-600">
                            Email sent successfully!
                          </h3>
                          <p className="text-muted-foreground">
                            Your message has been delivered
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Recipients */}
                <div className="space-y-4 mb-6">
                  <div className="grid gap-4">
                    <div>
                      <Label htmlFor="to" className="text-sm font-medium">
                        To
                      </Label>
                      <Input
                        id="to"
                        value={to}
                        onChange={(e) => {
                          setTo(e.target.value);
                          setHasUnsavedChanges(true);
                        }}
                        placeholder="recipient@example.com"
                        className="mt-1 h-12 text-base"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {!showCc && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowCc(true)}
                          className="text-xs hover:bg-muted/50"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          CC
                        </Button>
                      )}
                      {!showBcc && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowBcc(true)}
                          className="text-xs hover:bg-muted/50"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          BCC
                        </Button>
                      )}
                    </div>

                    {showCc && (
                      <div className="animate-in slide-in-from-top-2 duration-200">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="cc" className="text-sm font-medium">
                            CC
                          </Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowCc(false);
                              setCc("");
                            }}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                        </div>
                        <Input
                          id="cc"
                          value={cc}
                          onChange={(e) => {
                            setCc(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="cc@example.com"
                          className="mt-1 h-12 text-base"
                        />
                      </div>
                    )}

                    {showBcc && (
                      <div className="animate-in slide-in-from-top-2 duration-200">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="bcc" className="text-sm font-medium">
                            BCC
                          </Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowBcc(false);
                              setBcc("");
                            }}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                        </div>
                        <Input
                          id="bcc"
                          value={bcc}
                          onChange={(e) => {
                            setBcc(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="bcc@example.com"
                          className="mt-1 h-12 text-base"
                        />
                      </div>
                    )}
                  </div>

                  {/* Subject */}
                  <div>
                    <Label htmlFor="subject" className="text-sm font-medium">
                      Subject
                    </Label>
                    <Input
                      id="subject"
                      value={subject}
                      onChange={(e) => {
                        setSubject(e.target.value);
                        setHasUnsavedChanges(true);
                      }}
                      placeholder="Email subject"
                      className="mt-1 h-12 text-base font-medium"
                    />
                  </div>
                </div>

                <Separator className="mb-6" />

                {/* Editor Toolbar */}
                <div className="flex items-center gap-1 p-3 border rounded-xl bg-muted/30 mb-4">
                  <Button
                    variant={editor.isActive("bold") ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className="transition-all duration-150"
                  >
                    <Bold className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={editor.isActive("italic") ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    className="transition-all duration-150"
                  >
                    <Italic className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={
                      editor.isActive("underline") ? "secondary" : "ghost"
                    }
                    size="sm"
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                    className="transition-all duration-150"
                  >
                    <Underline className="w-4 h-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-2" />
                  <Button variant="ghost" size="sm" onClick={insertLink}>
                    <LinkIcon className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={insertImage}>
                    <ImageIcon className="w-4 h-4" />
                  </Button>
                </div>

                {/* Editor */}
                <div className="flex-1 border rounded-xl p-4 focus-within:ring-2 focus-within:ring-ring bg-background/50 backdrop-blur-sm">
                  <EditorContent
                    editor={editor}
                    className="prose max-w-none [&_.ProseMirror]:min-h-[300px] [&_.ProseMirror]:outline-none [&_.ProseMirror]:text-base [&_.ProseMirror]:leading-relaxed"
                  />
                </div>

                {/* Attachments */}
                {attachments.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <Label className="text-sm font-medium">Attachments</Label>
                    <div className="space-y-2">
                      {attachments.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border animate-in slide-in-from-left-2 duration-200"
                        >
                          <div className="flex items-center gap-3">
                            <Paperclip className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm font-medium">
                              {file.name}
                            </span>
                            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAttachment(index)}
                            className="hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-between pt-6 mt-auto border-t">
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      multiple
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload"
                    />
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="hover:bg-muted/50 bg-transparent"
                      >
                        <span>
                          <Paperclip className="w-4 h-4 mr-2" />
                          Attach Files
                        </span>
                      </Button>
                    </Label>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={saveDraft}
                      disabled={isSavingDraft}
                      className="hover:bg-muted/50 bg-transparent"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {isSavingDraft ? "Saving..." : "Save Draft"}
                    </Button>
                  </div>

                  <Button
                    onClick={handleSend}
                    disabled={isLoading}
                    size="lg"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 transition-all duration-200 hover:scale-105"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {isLoading ? "Sending..." : "Send Email"}
                  </Button>
                </div>
              </div>

              {showInsights && (
                <div className="w-80 border-l bg-muted/20 p-6 overflow-y-auto animate-in slide-in-from-right-2 duration-300">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    Email Insights
                  </h3>

                  <div className="space-y-4">
                    {/* Readability Score */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Readability</span>
                        <span className="text-lg font-bold text-green-600">
                          {insights.readability}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${insights.readability}%` }}
                        />
                      </div>
                    </div>

                    {/* Word Count */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center gap-2 mb-1">
                        <Eye className="w-4 h-4 text-blue-500" />
                        <span className="text-sm font-medium">Word Count</span>
                      </div>
                      <span className="text-2xl font-bold">
                        {insights.wordCount}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        ~{insights.estimatedReadTime} read
                      </p>
                    </div>

                    {/* Recipients */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-4 h-4 text-purple-500" />
                        <span className="text-sm font-medium">Recipients</span>
                      </div>
                      <span className="text-2xl font-bold">
                        {insights.recipients}
                      </span>
                    </div>

                    {/* Sentiment */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-medium">Tone</span>
                      </div>
                      <span className="text-lg font-semibold">
                        {insights.sentiment}
                      </span>
                    </div>

                    {/* Best Time to Send */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-indigo-500" />
                        <span className="text-sm font-medium">Best Time</span>
                      </div>
                      <span className="text-lg font-semibold">
                        {insights.bestTimeToSend}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Optimal send time
                      </p>
                    </div>

                    {/* Open Rate Prediction */}
                    <div className="p-4 rounded-lg bg-background/50 border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">
                          Predicted Open Rate
                        </span>
                        <span className="text-lg font-bold text-blue-600">
                          {insights.openRatePrediction}
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: insights.openRatePrediction }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
