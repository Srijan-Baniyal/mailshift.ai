"use client";

import type React from "react";
import { useState, useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import Underline from "@tiptap/extension-underline";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import BulletList from "@tiptap/extension-bullet-list";
import OrderedList from "@tiptap/extension-ordered-list";
import ListItem from "@tiptap/extension-list-item";
import Blockquote from "@tiptap/extension-blockquote";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import CodeBlock from "@tiptap/extension-code-block";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import Focus from "@tiptap/extension-focus";
import Typography from "@tiptap/extension-typography";
import FontSize from "@tiptap/extension-font-size";
import { Emoji } from "@tiptap/extension-emoji";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Send,
  Paperclip,
  Save,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  LinkIcon,
  X,
  Plus,
  Minus,
  Clock,
  CheckCircle,
  Eye,
  TrendingUp,
  Users,
  Zap,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Highlighter,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  List,
  ListOrdered,
  Quote,
  Minus as HorizontalRuleIcon,
  Code2,
  Table as TableIcon,
  Palette,
  Type,
  Smile,
  ChevronDown,
  Minus as MinusIcon,
  Plus as PlusIcon,
} from "lucide-react";
import { serializeFiles } from "@/lib/EmailUtilities/email-schemas";
import { parseEmailRecipients } from "@/lib/EmailUtilities/sanitize-html";
import { apiClient } from "@/lib/EmailUtilities/api-client";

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
  const [showTextColorPicker, setShowTextColorPicker] = useState(false);
  const [showHighlightColorPicker, setShowHighlightColorPicker] =
    useState(false);
  const [showFontSizePicker, setShowFontSizePicker] = useState(false);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [showTableDialog, setShowTableDialog] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableColumns, setTableColumns] = useState(3);
  const [includeHeader, setIncludeHeader] = useState(true);
  const [tableAlignment, setTableAlignment] = useState<
    "left" | "center" | "right"
  >("center");

  // Rich text editor
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // Disable default extensions that we want to configure separately
        bulletList: false,
        orderedList: false,
        listItem: false,
        blockquote: false,
        horizontalRule: false,
        codeBlock: false,
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Highlight.configure({
        multicolor: true,
      }),
      Underline,
      Subscript,
      Superscript,
      BulletList.configure({
        HTMLAttributes: {
          class: "list-disc list-inside",
        },
      }),
      OrderedList.configure({
        HTMLAttributes: {
          class: "list-decimal list-inside",
        },
      }),
      ListItem,
      Blockquote.configure({
        HTMLAttributes: {
          class: "border-l-4 border-gray-300 pl-4 italic",
        },
      }),
      HorizontalRule.configure({
        HTMLAttributes: {
          class: "my-4 border-gray-300",
        },
      }),
      CodeBlock.configure({
        HTMLAttributes: {
          class:
            "bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm",
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class:
            "table-auto border-collapse border border-gray-300 dark:border-gray-600 w-full max-w-full",
        },
      }),
      TableRow.configure({
        HTMLAttributes: {
          class: "border border-gray-300 dark:border-gray-600",
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class:
            "border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 font-semibold p-3",
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: "border border-gray-300 dark:border-gray-600 p-3",
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-500 underline",
        },
      }),
      Placeholder.configure({
        placeholder: "Start composing your email...",
      }),
      CharacterCount,
      Focus.configure({
        className: "has-focus",
        mode: "all",
      }),
      Typography,
      Emoji.configure({
        enableEmoticons: true,
      }),
    ],
    content: initialData?.message || "",
    onUpdate: ({ editor }) => {
      setHasUnsavedChanges(true);

      // Auto-formatting features
      const { state } = editor.view;
      const { selection } = state;
      const { $from } = selection;

      // Auto-convert URLs to links
      if (selection.empty) {
        const textBefore = $from.nodeBefore?.textContent || "";
        const urlRegex = /(https?:\/\/[^\s]+)/g;

        if (urlRegex.test(textBefore)) {
          setTimeout(() => {
            const currentContent = editor.getHTML();
            const updatedContent = currentContent.replace(
              /(https?:\/\/[^\s<>]+)(?![^<]*>)/g,
              '<a href="$1" class="text-blue-500 underline">$1</a>'
            );
            if (updatedContent !== currentContent) {
              editor.commands.setContent(updatedContent);
            }
          }, 100);
        }
      }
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
    characterCount: editor?.storage.characterCount?.characters() || 0,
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

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        showTextColorPicker ||
        showHighlightColorPicker ||
        showFontSizePicker
      ) {
        const target = event.target as HTMLElement;
        if (
          !target.closest(".color-picker-container") &&
          !target.closest(".font-picker-container")
        ) {
          setShowTextColorPicker(false);
          setShowHighlightColorPicker(false);
          setShowFontSizePicker(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showTextColorPicker, showHighlightColorPicker, showFontSizePicker]);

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

  const insertLink = useCallback(() => {
    const selection = editor?.state.selection;
    const selectedText = editor?.state.doc.textBetween(
      selection?.from || 0,
      selection?.to || 0
    );

    setLinkText(selectedText || "");
    setLinkUrl("");
    setShowLinkDialog(true);
  }, [editor]);

  const handleInsertLink = () => {
    if (!linkUrl.trim() || !editor) return;

    if (linkText.trim()) {
      // Insert new text with link
      editor
        .chain()
        .focus()
        .insertContent(
          `<a href="${linkUrl}" class="text-blue-500 underline">${linkText}</a>`
        )
        .run();
    } else {
      // Apply link to current selection
      editor.chain().focus().setLink({ href: linkUrl }).run();
    }

    setShowLinkDialog(false);
    setLinkUrl("");
    setLinkText("");
  };

  const handleInsertTable = () => {
    if (!editor) return;

    // Insert the table first
    editor
      .chain()
      .focus()
      .insertTable({
        rows: tableRows,
        cols: tableColumns,
        withHeaderRow: includeHeader,
      })
      .run();

    // Apply alignment styling after insertion
    setTimeout(() => {
      const alignmentClass =
        tableAlignment === "center"
          ? "mx-auto"
          : tableAlignment === "right"
          ? "ml-auto"
          : "";

      if (alignmentClass) {
        // Find the last inserted table and add alignment class
        const tableElement =
          editor.view.dom.querySelector("table:last-of-type");
        if (tableElement) {
          tableElement.classList.add(alignmentClass);
        }
      }
    }, 100);

    setShowTableDialog(false);
    setTableRows(3);
    setTableColumns(3);
    setIncludeHeader(true);
    setTableAlignment("center");
  };

  if (!editor || !isOpen) {
    return null;
  }

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen min-h-screen bg-black/50 backdrop-blur-md z-50 animate-in fade-in-0 duration-300"
        style={{ minHeight: "100vh", minWidth: "100vw" }}
      >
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
                <div className="flex flex-wrap items-center gap-1 p-3 border rounded-xl bg-muted/30 mb-4">
                  {/* Text Formatting */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={editor.isActive("bold") ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => editor.chain().focus().toggleBold().run()}
                      className="transition-all duration-200 hover:scale-105"
                      title="Bold (Ctrl+B)"
                    >
                      <Bold className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("italic") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleItalic().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Italic (Ctrl+I)"
                    >
                      <Italic className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("underline") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleUnderline().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Underline (Ctrl+U)"
                    >
                      <UnderlineIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("strike") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleStrike().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Strikethrough"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Font Size Control */}
                  <div className="relative font-picker-container">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowFontSizePicker(!showFontSizePicker)}
                      className="transition-all duration-200 hover:scale-105"
                      title="Font Size"
                    >
                      <Type className="w-4 h-4 mr-1" />
                      <ChevronDown className="w-3 h-3" />
                    </Button>
                    {showFontSizePicker && (
                      <div className="absolute top-full mt-2 left-0 bg-background border border-border rounded-lg shadow-lg z-20 p-3 min-w-[200px] animate-in slide-in-from-top-2 duration-200">
                        <div className="text-xs font-medium text-muted-foreground mb-2">
                          Font Size
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {[
                            8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36,
                            48, 72,
                          ].map((size) => (
                            <Button
                              key={size}
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                editor
                                  .chain()
                                  .focus()
                                  .setFontSize(`${size}px`)
                                  .run();
                                setShowFontSizePicker(false);
                              }}
                              className="h-8 text-xs justify-center hover:bg-accent transition-colors"
                            >
                              {size}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Text Color */}
                  <div className="relative color-picker-container">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setShowTextColorPicker(!showTextColorPicker)
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Text Color"
                    >
                      <Type className="w-4 h-4" />
                      <div className="w-3 h-1 bg-current rounded-full mt-1"></div>
                    </Button>
                    {showTextColorPicker && (
                      <div className="absolute top-full mt-2 left-0 bg-background border border-border rounded-xl shadow-xl z-20 p-4 animate-in slide-in-from-top-2 duration-300 min-w-[280px]">
                        <div className="space-y-4">
                          <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Type className="w-4 h-4" />
                            Text Color
                          </div>

                          {/* Popular Colors */}
                          <div className="space-y-3">
                            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Popular
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {[
                                { color: "#000000", name: "Black" },
                                { color: "#374151", name: "Dark Gray" },
                                { color: "#EF4444", name: "Red" },
                                { color: "#3B82F6", name: "Blue" },
                                { color: "#22C55E", name: "Green" },
                                { color: "#F97316", name: "Orange" },
                                { color: "#8B5CF6", name: "Purple" },
                                { color: "#EC4899", name: "Pink" },
                              ].map(({ color, name }) => (
                                <button
                                  key={color}
                                  onClick={() => {
                                    editor
                                      .chain()
                                      .focus()
                                      .setColor(color)
                                      .run();
                                    setShowTextColorPicker(false);
                                  }}
                                  className="group relative w-8 h-8 rounded-full border-2 border-border hover:border-primary hover:scale-110 transition-all duration-200 shadow-md hover:shadow-lg"
                                  style={{ backgroundColor: color }}
                                  title={name}
                                >
                                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-muted-foreground whitespace-nowrap">
                                    {name}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Extended Palette */}
                          <div className="space-y-3">
                            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Extended Palette
                            </div>
                            <div className="grid grid-cols-8 gap-2">
                              {[
                                "#6B7280",
                                "#9CA3AF",
                                "#D1D5DB",
                                "#F3F4F6",
                                "#DC2626",
                                "#F59E0B",
                                "#EAB308",
                                "#84CC16",
                                "#10B981",
                                "#06B6D4",
                                "#0EA5E9",
                                "#3B82F6",
                                "#6366F1",
                                "#8B5CF6",
                                "#A855F7",
                                "#D946EF",
                                "#EC4899",
                                "#F43F5E",
                                "#E11D48",
                                "#BE123C",
                                "#92400E",
                                "#78350F",
                                "#451A03",
                                "#1C1917",
                              ].map((color) => (
                                <button
                                  key={color}
                                  onClick={() => {
                                    editor
                                      .chain()
                                      .focus()
                                      .setColor(color)
                                      .run();
                                    setShowTextColorPicker(false);
                                  }}
                                  className="w-6 h-6 rounded-full border border-border/50 hover:border-primary hover:scale-110 transition-all duration-200 shadow-sm hover:shadow-md"
                                  style={{ backgroundColor: color }}
                                  title={color}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-border">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                editor.chain().focus().unsetColor().run();
                                setShowTextColorPicker(false);
                              }}
                              className="w-full text-xs font-medium"
                            >
                              Remove Color
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Highlight Color */}
                  <div className="relative color-picker-container">
                    <Button
                      variant={
                        editor.isActive("highlight") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        setShowHighlightColorPicker(!showHighlightColorPicker)
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Highlight"
                    >
                      <Highlighter className="w-4 h-4" />
                    </Button>
                    {showHighlightColorPicker && (
                      <div className="absolute top-full mt-2 left-0 bg-background border border-border rounded-xl shadow-xl z-20 p-4 animate-in slide-in-from-top-2 duration-300 min-w-[280px]">
                        <div className="space-y-4">
                          <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Highlighter className="w-4 h-4" />
                            Highlight Color
                          </div>

                          {/* Popular Highlights */}
                          <div className="space-y-3">
                            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Popular
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {[
                                { color: "#FEF3C7", name: "Yellow" },
                                { color: "#FED7AA", name: "Orange" },
                                { color: "#FECACA", name: "Red" },
                                { color: "#DCFCE7", name: "Green" },
                                { color: "#DBEAFE", name: "Blue" },
                                { color: "#E0E7FF", name: "Indigo" },
                                { color: "#EDE9FE", name: "Purple" },
                                { color: "#FCE7F3", name: "Pink" },
                              ].map(({ color, name }) => (
                                <button
                                  key={color}
                                  onClick={() => {
                                    editor
                                      .chain()
                                      .focus()
                                      .setHighlight({ color })
                                      .run();
                                    setShowHighlightColorPicker(false);
                                  }}
                                  className="group relative w-8 h-8 rounded-full border-2 border-border hover:border-primary hover:scale-110 transition-all duration-200 shadow-md hover:shadow-lg"
                                  style={{ backgroundColor: color }}
                                  title={name}
                                >
                                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-muted-foreground whitespace-nowrap">
                                    {name}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Extended Highlight Palette */}
                          <div className="space-y-3">
                            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              Extended Palette
                            </div>
                            <div className="grid grid-cols-6 gap-2">
                              {[
                                "#FFFBEB",
                                "#FEF3C7",
                                "#FED7AA",
                                "#FDBA74",
                                "#F0FDF4",
                                "#DCFCE7",
                                "#BBF7D0",
                                "#86EFAC",
                                "#F0F9FF",
                                "#DBEAFE",
                                "#BFDBFE",
                                "#93C5FD",
                                "#F0F4FF",
                                "#E0E7FF",
                                "#C7D2FE",
                                "#A5B4FC",
                                "#FAF5FF",
                                "#EDE9FE",
                                "#DDD6FE",
                                "#C4B5FD",
                                "#FDF2F8",
                                "#FCE7F3",
                                "#FBCFE8",
                                "#F9A8D4",
                              ].map((color) => (
                                <button
                                  key={color}
                                  onClick={() => {
                                    editor
                                      .chain()
                                      .focus()
                                      .setHighlight({ color })
                                      .run();
                                    setShowHighlightColorPicker(false);
                                  }}
                                  className="w-6 h-6 rounded-full border border-border/50 hover:border-primary hover:scale-110 transition-all duration-200 shadow-sm hover:shadow-md"
                                  style={{ backgroundColor: color }}
                                  title={color}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-border">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                editor.chain().focus().unsetHighlight().run();
                                setShowHighlightColorPicker(false);
                              }}
                              className="w-full text-xs font-medium"
                            >
                              Remove Highlight
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Text Alignment */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={
                        editor.isActive({ textAlign: "left" })
                          ? "secondary"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().setTextAlign("left").run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Align Left"
                    >
                      <AlignLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive({ textAlign: "center" })
                          ? "secondary"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().setTextAlign("center").run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Align Center"
                    >
                      <AlignCenter className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive({ textAlign: "right" })
                          ? "secondary"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().setTextAlign("right").run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Align Right"
                    >
                      <AlignRight className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive({ textAlign: "justify" })
                          ? "secondary"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().setTextAlign("justify").run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Justify"
                    >
                      <AlignJustify className="w-4 h-4" />
                    </Button>
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Lists */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={
                        editor.isActive("bulletList") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Bullet List"
                    >
                      <List className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("orderedList") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Numbered List"
                    >
                      <ListOrdered className="w-4 h-4" />
                    </Button>
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Special Formatting */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={
                        editor.isActive("subscript") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleSubscript().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Subscript"
                    >
                      <SubscriptIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("superscript") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleSuperscript().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Superscript"
                    >
                      <SuperscriptIcon className="w-4 h-4" />
                    </Button>
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Content Elements */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={
                        editor.isActive("blockquote") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleBlockquote().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Quote"
                    >
                      <Quote className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={
                        editor.isActive("codeBlock") ? "secondary" : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().toggleCodeBlock().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Code Block"
                    >
                      <Code2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        editor.chain().focus().setHorizontalRule().run()
                      }
                      className="transition-all duration-200 hover:scale-105"
                      title="Horizontal Rule"
                    >
                      <HorizontalRuleIcon className="w-4 h-4" />
                    </Button>
                  </div>

                  <Separator orientation="vertical" className="h-6 mx-2" />

                  {/* Media & Links */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant={editor.isActive("link") ? "secondary" : "ghost"}
                      size="sm"
                      onClick={insertLink}
                      className="transition-all duration-200 hover:scale-105"
                      title="Insert Link"
                    >
                      <LinkIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowTableDialog(true)}
                      className="transition-all duration-200 hover:scale-105"
                      title="Insert Table"
                    >
                      <TableIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const emoji = window.prompt(
                          "Enter emoji or :emoji_name:"
                        );
                        if (emoji) {
                          editor.chain().focus().insertContent(emoji).run();
                        }
                      }}
                      className="transition-all duration-200 hover:scale-105"
                      title="Insert Emoji"
                    >
                      <Smile className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Editor */}
                <div className="flex-1 border rounded-xl p-4 focus-within:ring-2 focus-within:ring-ring bg-background/50 backdrop-blur-sm">
                  <EditorContent
                    editor={editor}
                    className="prose max-w-none [&_.ProseMirror]:min-h-[300px] [&_.ProseMirror]:outline-none [&_.ProseMirror]:text-base [&_.ProseMirror]:leading-relaxed [&_table]:border-collapse [&_table]:border [&_table]:border-gray-300 [&_table]:dark:border-gray-600 [&_table.mx-auto]:mx-auto [&_table.ml-auto]:ml-auto [&_td]:border [&_td]:border-gray-300 [&_td]:dark:border-gray-600 [&_td]:p-3 [&_th]:border [&_th]:border-gray-300 [&_th]:dark:border-gray-600 [&_th]:p-3 [&_th]:bg-gray-100 [&_th]:dark:bg-gray-800 [&_th]:font-semibold"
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
                      title="Attach Files"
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

      {/* Link Dialog */}
      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="linkText">Link Text</Label>
              <Input
                id="linkText"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="Enter link text (optional)"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="linkUrl">URL</Label>
              <Input
                id="linkUrl"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="mt-1"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleInsertLink} disabled={!linkUrl.trim()}>
              Insert Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Table Dialog */}
      <Dialog open={showTableDialog} onOpenChange={setShowTableDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Table</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tableRows">Rows</Label>
                <Input
                  id="tableRows"
                  type="number"
                  min="1"
                  max="20"
                  value={tableRows}
                  onChange={(e) =>
                    setTableRows(
                      Math.max(1, Math.min(20, parseInt(e.target.value) || 1))
                    )
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="tableColumns">Columns</Label>
                <Input
                  id="tableColumns"
                  type="number"
                  min="1"
                  max="10"
                  value={tableColumns}
                  onChange={(e) =>
                    setTableColumns(
                      Math.max(1, Math.min(10, parseInt(e.target.value) || 1))
                    )
                  }
                  className="mt-1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeHeader"
                  checked={includeHeader}
                  onCheckedChange={(checked) =>
                    setIncludeHeader(checked === true)
                  }
                />
                <Label
                  htmlFor="includeHeader"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Include header row
                </Label>
              </div>

              <div>
                <Label htmlFor="tableAlignment">Table Alignment</Label>
                <Select
                  value={tableAlignment}
                  onValueChange={(value: "left" | "center" | "right") =>
                    setTableAlignment(value)
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select alignment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">
                      <div className="flex items-center gap-2">
                        <AlignLeft className="w-4 h-4" />
                        Left
                      </div>
                    </SelectItem>
                    <SelectItem value="center">
                      <div className="flex items-center gap-2">
                        <AlignCenter className="w-4 h-4" />
                        Center
                      </div>
                    </SelectItem>
                    <SelectItem value="right">
                      <div className="flex items-center gap-2">
                        <AlignRight className="w-4 h-4" />
                        Right
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Table Preview */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Preview</Label>
              <div className="border rounded-lg p-4 bg-muted/30">
                <div className="text-center text-sm text-muted-foreground mb-3">
                  {tableRows} × {tableColumns} table
                  {includeHeader ? " with header" : ""} - {tableAlignment}{" "}
                  aligned
                </div>
                <div
                  className={`flex ${
                    tableAlignment === "center"
                      ? "justify-center"
                      : tableAlignment === "right"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className="grid gap-1 border border-border rounded-md p-2 bg-background"
                    style={{
                      gridTemplateColumns: `repeat(${Math.min(
                        tableColumns,
                        4
                      )}, 1fr)`,
                      width: "fit-content",
                    }}
                  >
                    {Array.from(
                      { length: Math.min(tableRows * tableColumns, 16) },
                      (_, i) => (
                        <div
                          key={i}
                          className={`h-6 w-8 border border-border rounded-sm ${
                            includeHeader && i < tableColumns
                              ? "bg-accent"
                              : "bg-muted"
                          }`}
                        />
                      )
                    )}
                  </div>
                </div>
                {tableRows * tableColumns > 16 && (
                  <div className="text-center text-xs text-muted-foreground mt-2">
                    ... and {tableRows * tableColumns - 16} more cells
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTableDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleInsertTable}>Insert Table</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
