"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { 
  Send, 
  Paperclip, 
  Save, 
  Bold, 
  Italic, 
  Underline,
  Link as LinkIcon,
  Image as ImageIcon,
  X,
  Plus,
  Minus
} from 'lucide-react';
import { 
  serializeFiles,
} from '@/lib/email-schemas';
import { 
  parseEmailRecipients,
} from '@/lib/sanitize-html';
import { apiClient } from '@/lib/api-client';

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
}

export default function EmailComposer({ 
  initialData, 
  onClose, 
  onSent 
}: EmailComposerProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(initialData?.draftId || null);
  
  // Form state
  const [to, setTo] = useState(initialData?.to || '');
  const [cc, setCc] = useState(initialData?.cc || '');
  const [bcc, setBcc] = useState(initialData?.bcc || '');
  const [subject, setSubject] = useState(initialData?.subject || '');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCc, setShowCc] = useState(!!initialData?.cc);
  const [showBcc, setShowBcc] = useState(!!initialData?.bcc);
  
  // Rich text editor
  const editor = useEditor({
    immediatelyRender:false,
    extensions: [
      StarterKit,
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-lg',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline',
        },
      }),
    ],
    content: initialData?.message || '',
    onUpdate: () => {
      setHasUnsavedChanges(true);
    },
  });

  // Auto-save draft functionality
  useEffect(() => {
    if (!hasUnsavedChanges || !editor) return;
    
    const saveTimeout = setTimeout(() => {
      saveDraft();
    }, 3000); // Auto-save after 3 seconds of inactivity
    
    return () => clearTimeout(saveTimeout);
  }, [hasUnsavedChanges, to, cc, bcc, subject, editor?.getHTML()]);

  const saveDraft = async () => {
    if (!editor || isSavingDraft) return;
    
    const messageText = editor.getText();
    if (!to.trim() || !subject.trim() || !messageText.trim()) return;
    
    try {
      setIsSavingDraft(true);
      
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
      
      const response = await apiClient.post('/emails/drafts', draftData);
      
      if (response.data.success && response.data.data.id !== draftId) {
        setDraftId(response.data.data.id);
      }
      
      setHasUnsavedChanges(false);
      toast.success('Draft saved');
    } catch (error) {
      console.error('Error saving draft:', error);
      toast.error('Failed to save draft');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSend = async () => {
    if (!editor) return;
    
    // Validate recipients
    const toRecipients = parseEmailRecipients(to);
    if (toRecipients.length === 0) {
      toast.error('Please enter at least one recipient');
      return;
    }
    
    if (!subject.trim()) {
      toast.error('Please enter a subject');
      return;
    }
    
    const messageText = editor.getText();
    if (!messageText.trim()) {
      toast.error('Please enter a message');
      return;
    }
    
    try {
      setIsLoading(true);
      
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
      
      const response = await apiClient.post('/emails/send', emailData);
      
      if (response.data.success) {
        toast.success('Email sent successfully');
        
        // Clear form
        setTo('');
        setCc('');
        setBcc('');
        setSubject('');
        setAttachments([]);
        editor.commands.clearContent();
        setHasUnsavedChanges(false);
        setDraftId(null);
        
        if (onSent) {
          onSent(response.data.data);
        }
        
        if (onClose) {
          onClose();
        }
      } else {
        toast.error(response.data.error || 'Failed to send email');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast.error('Failed to send email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const totalSize = [...attachments, ...files].reduce((sum, file) => sum + file.size, 0);
    
    // 25MB limit
    if (totalSize > 25 * 1024 * 1024) {
      toast.error('Total attachment size cannot exceed 25MB');
      return;
    }
    
    setAttachments(prev => [...prev, ...files]);
    setHasUnsavedChanges(true);
  }, [attachments]);

  const removeAttachment = useCallback((index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
    setHasUnsavedChanges(true);
  }, []);

  const insertImage = useCallback(() => {
    const url = window.prompt('Enter image URL:');
    if (url && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  }, [editor]);

  const insertLink = useCallback(() => {
    const url = window.prompt('Enter URL:');
    if (url && editor) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  if (!editor) {
    return <div>Loading editor...</div>;
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Compose Email</CardTitle>
          <div className="flex items-center gap-2">
            {isSavingDraft && (
              <span className="text-sm text-muted-foreground">Saving draft...</span>
            )}
            {onClose && (
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Recipients */}
        <div className="space-y-3">
          <div>
            <Label htmlFor="to">To</Label>
            <Input
              id="to"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setHasUnsavedChanges(true);
              }}
              placeholder="recipient@example.com"
              className="mt-1"
            />
          </div>
          
          <div className="flex items-center gap-2">
            {!showCc && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCc(true)}
                className="text-xs"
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
                className="text-xs"
              >
                <Plus className="w-3 h-3 mr-1" />
                BCC
              </Button>
            )}
          </div>
          
          {showCc && (
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="cc">CC</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowCc(false);
                    setCc('');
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
                className="mt-1"
              />
            </div>
          )}
          
          {showBcc && (
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="bcc">BCC</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowBcc(false);
                    setBcc('');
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
                className="mt-1"
              />
            </div>
          )}
        </div>
        
        {/* Subject */}
        <div>
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setHasUnsavedChanges(true);
            }}
            placeholder="Email subject"
            className="mt-1"
          />
        </div>
        
        <Separator />
        
        {/* Editor Toolbar */}
        <div className="flex items-center gap-1 p-2 border rounded-lg bg-muted/30">
          <Button
            variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="w-4 h-4" />
          </Button>
          <Button
            variant={editor.isActive('italic') ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="w-4 h-4" />
          </Button>
          <Button
            variant={editor.isActive('underline') ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Underline className="w-4 h-4" />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Button variant="ghost" size="sm" onClick={insertLink}>
            <LinkIcon className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={insertImage}>
            <ImageIcon className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Editor */}
        <div className="min-h-[200px] border rounded-lg p-3 focus-within:ring-2 focus-within:ring-ring">
          <EditorContent 
            editor={editor} 
            className="prose max-w-none [&_.ProseMirror]:min-h-[180px] [&_.ProseMirror]:outline-none"
          />
        </div>
        
        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="space-y-2">
            <Label>Attachments</Label>
            <div className="space-y-2">
              {attachments.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4" />
                    <span className="text-sm">{file.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeAttachment(index)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Actions */}
        <div className="flex items-center justify-between pt-4">
          <div className="flex items-center gap-2">
            <input
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <Label htmlFor="file-upload" className="cursor-pointer">
              <Button variant="outline" size="sm" asChild>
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
            >
              <Save className="w-4 h-4 mr-2" />
              {isSavingDraft ? 'Saving...' : 'Save Draft'}
            </Button>
          </div>
          
          <Button onClick={handleSend} disabled={isLoading}>
            <Send className="w-4 h-4 mr-2" />
            {isLoading ? 'Sending...' : 'Send'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
