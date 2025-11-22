"use client";

import { useState, useEffect } from 'react';
import { X, Mail, Building2, Hash, MapPin, Calendar, Users, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { EntityWithRelations, EntityType } from '@/types/graph-rag';

interface EntityDetailsProps {
  entityId: string | null;
  onClose: () => void;
  onViewInGraph?: (entityId: string) => void;
}

export default function EntityDetails({ entityId, onClose, onViewInGraph }: EntityDetailsProps) {
  const [entity, setEntity] = useState<EntityWithRelations | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entityId) {
      setEntity(null);
      return;
    }

    fetchEntityDetails();
  }, [entityId]);

  const fetchEntityDetails = async () => {
    if (!entityId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/graph-rag/entities/${entityId}`);
      const data = await response.json();

      if (data.success) {
        setEntity(data.data);
      } else {
        setError(data.error || 'Failed to load entity details');
      }
    } catch (err) {
      setError('An error occurred while loading entity details');
      console.error('Error fetching entity:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!entityId) return null;

  const getEntityIcon = (type: EntityType) => {
    switch (type) {
      case 'person':
        return <Users className="w-5 h-5" />;
      case 'organization':
        return <Building2 className="w-5 h-5" />;
      case 'topic':
        return <Hash className="w-5 h-5" />;
      case 'location':
        return <MapPin className="w-5 h-5" />;
      case 'event':
        return <Calendar className="w-5 h-5" />;
      default:
        return <Hash className="w-5 h-5" />;
    }
  };

  const getTypeColor = (type: EntityType) => {
    const colors: Record<EntityType, string> = {
      person: 'bg-blue-500/10 text-blue-500',
      organization: 'bg-purple-500/10 text-purple-500',
      topic: 'bg-green-500/10 text-green-500',
      project: 'bg-amber-500/10 text-amber-500',
      location: 'bg-red-500/10 text-red-500',
      event: 'bg-pink-500/10 text-pink-500',
    };
    return colors[type] || 'bg-gray-500/10 text-gray-500';
  };

  return (
    <Card className="h-full flex flex-col border-l-0 rounded-l-none">
      <CardHeader className="flex-none pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${entity ? getTypeColor(entity.type) : 'bg-gray-500/10'}`}>
              {entity && getEntityIcon(entity.type)}
            </div>
            <div>
              <CardTitle className="text-xl">Entity Details</CardTitle>
              {entity && (
                <Badge className={`mt-1 ${getTypeColor(entity.type)}`}>
                  {entity.type}
                </Badge>
              )}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-4">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {error && (
            <div className="p-4 bg-destructive/10 text-destructive rounded-lg">
              <p className="text-sm">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={fetchEntityDetails}
              >
                Retry
              </Button>
            </div>
          )}

          {entity && !loading && (
            <div className="space-y-6">
              {/* Entity Info */}
              <div>
                <h3 className="text-2xl font-bold mb-2">{entity.name}</h3>
                <div className="space-y-2 text-sm">
                  {entity.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4" />
                      <span>{entity.email}</span>
                    </div>
                  )}
                  {entity.domain && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <ExternalLink className="w-4 h-4" />
                      <span>{entity.domain}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <span>Confidence: {(entity.confidence * 100).toFixed(0)}%</span>
                    <span>•</span>
                    <span>{entity.mentionCount} mentions</span>
                  </div>
                </div>

                {onViewInGraph && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => onViewInGraph(entity.id)}
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View in Graph
                  </Button>
                )}
              </div>

              <Separator />

              {/* Related Entities */}
              {entity.relatedEntities && entity.relatedEntities.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3">Related Entities</h4>
                  <div className="space-y-2">
                    {entity.relatedEntities.slice(0, 10).map((rel, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                        onClick={() => onViewInGraph && onViewInGraph(rel.entity.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getEntityIcon(rel.entity.type)}
                            <span className="font-medium">{rel.entity.name}</span>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {rel.relationshipType}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Strength: {(rel.strength * 100).toFixed(0)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Mentions */}
              {entity.recentMentions && entity.recentMentions.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-semibold mb-3">Recent Mentions</h4>
                    <div className="space-y-2">
                      {entity.recentMentions.map((mention, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            <Mail className="w-4 h-4 mt-0.5 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">
                                {mention.subject}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {new Date(mention.date).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Communication Patterns (for people) */}
              {entity.communicationPatterns && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-semibold mb-3">Communication Patterns</h4>
                    <div className="space-y-3">
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Total Interactions
                        </p>
                        <p className="text-2xl font-bold">
                          {entity.communicationPatterns.totalInteractions}
                        </p>
                      </div>

                      {entity.communicationPatterns.lastInteraction && (
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            Last Interaction
                          </p>
                          <p className="text-sm font-medium">
                            {new Date(entity.communicationPatterns.lastInteraction).toLocaleDateString()}
                          </p>
                        </div>
                      )}

                      {entity.communicationPatterns.topContacts.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Top Contacts</p>
                          <div className="space-y-2">
                            {entity.communicationPatterns.topContacts.map((contact, idx) => (
                              <div key={idx} className="flex items-center justify-between text-sm">
                                <span className="truncate">{contact.name || contact.email}</span>
                                <Badge variant="secondary">{contact.count}</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
