"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  FileText, 
  User2, 
  Calendar, 
  Mail, 
  ExternalLink,
  Sparkles,
  X 
} from 'lucide-react';
import { format } from 'date-fns';

export interface SourcePreviewProps {
  source: {
    id: string;
    type: 'email' | 'entity';
    title: string;
    subject?: string;
    sender?: string;
    date?: Date;
    snippet?: string;
    relevance?: number;
    matchedKeywords?: string[];
    matchedEntities?: string[];
    explanation?: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onViewFull?: (id: string) => void;
}

export default function SourcePreview({ source, isOpen, onClose, onViewFull }: SourcePreviewProps) {
  const [showFullExplanation, setShowFullExplanation] = useState(false);

  const highlightText = (text: string, keywords: string[] = []) => {
    if (!keywords || keywords.length === 0) return text;
    
    let highlighted = text;
    keywords.forEach(keyword => {
      const regex = new RegExp(`(${keyword})`, 'gi');
      highlighted = highlighted.replace(regex, '<mark class="bg-yellow-300 dark:bg-yellow-600">$1</mark>');
    });
    
    return highlighted;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1 pr-4">
              <DialogTitle className="text-xl mb-2">
                {source.type === 'email' && <FileText className="inline w-5 h-5 mr-2" />}
                {source.type === 'entity' && <User2 className="inline w-5 h-5 mr-2" />}
                {source.title}
              </DialogTitle>
              {source.relevance && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm text-muted-foreground">Relevance:</span>
                  <div className="flex items-center gap-1">
                    <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${source.relevance * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">{(source.relevance * 100).toFixed(0)}%</span>
                  </div>
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <Separator />

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            {/* Email Metadata */}
            {source.type === 'email' && (
              <div className="space-y-3">
                {source.subject && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Subject</p>
                    <p className="text-sm">{source.subject}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-4">
                  {source.sender && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">{source.sender}</span>
                    </div>
                  )}
                  {source.date &&( <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">{format(source.date, 'PPP')}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Preview/Snippet */}
            {source.snippet && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Preview</p>
                <div 
                  className="text-sm bg-muted p-3 rounded-md"
                  dangerouslySetInnerHTML={{ 
                    __html: highlightText(source.snippet, source.matchedKeywords) 
                  }}
                />
              </div>
            )}

            {/* Matched Keywords */}
            {source.matchedKeywords && source.matchedKeywords.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Matched Keywords</p>
                <div className="flex flex-wrap gap-2">
                  {source.matchedKeywords.map((keyword, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Matched Entities */}
            {source.matchedEntities && source.matchedEntities.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Related Entities</p>
                <div className="flex flex-wrap gap-2">
                  {source.matchedEntities.map((entity, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      <User2 className="w-3 h-3 mr-1" />
                      {entity}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Explanation */}
            {source.explanation && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <p className="text-sm font-medium">Why this source?</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFullExplanation(!showFullExplanation)}
                  >
                    {showFullExplanation ? 'Hide' : 'Show'} details
                  </Button>
                </div>
                {showFullExplanation && (
                  <div className="text-xs bg-secondary/50 p-3 rounded-md font-mono whitespace-pre-wrap">
                    {source.explanation}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <Separator />

        {/* Actions */}
        <div className="flex justify-between items-center pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {onViewFull && (
            <Button onClick={() => onViewFull(source.id)} size="sm">
              <ExternalLink className="w-4 h-4 mr-2" />
              View Full Email
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
