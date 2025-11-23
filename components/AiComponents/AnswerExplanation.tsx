"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Sparkles,
  Search,
  Network,
  FileKey,
  TrendingUp,
  Info
} from 'lucide-react';

export interface AnswerExplanationProps {
  explanation: {
    vectorScore: number;
    graphScore: number;
    keywordScore: number;
    recencyScore: number;
    totalScore: number;
    matchedEntities: string[];
    keywordMatches: Array<{
      term: string;
      field: string;
    }>;
    sourceCount: number;
  };
}

export default function AnswerExplanation({ explanation }: AnswerExplanationProps) {
  const getScoreColor = (score: number) => {
    if (score >= 0.7) return 'text-green-600 dark:text-green-400';
    if (score >= 0.4) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const ScoreBar = ({ label, score, icon: Icon, color }: { 
    label: string; 
    score: number; 
    icon: any;
    color: string;
  }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${color}`} />
          <span className="text-sm font-medium">{label}</span>
        </div>
        <span className={`text-sm font-semibold ${getScoreColor(score)}`}>
          {(score * 100).toFixed(0)}%
        </span>
      </div>
      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
        <div 
          className={`h-full ${color.replace('text-', 'bg-')} rounded-full transition-all duration-500`}
          style={{ width: `${score * 100}%` }}
        />
      </div>
    </div>
  );

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Info className="w-5 h-5 text-primary" />
          How was this answer generated?
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Score */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Confidence</span>
            <span className={`text-lg font-bold ${getScoreColor(explanation.totalScore)}`}>
              {(explanation.totalScore * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
              style={{ width: `${explanation.totalScore * 100}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Based on {explanation.sourceCount} source{explanation.sourceCount !== 1 ? 's' : ''}
          </p>
        </div>

        <Separator />

        {/* Retrieval Method Scores */}
        <div className="space-y-3">
          <p className="font-semibold mb-2 text-sm">Retrieval Methods</p>
          
          <ScoreBar 
            label="Semantic Search"
            score={explanation.vectorScore}
            icon={Sparkles}
            color="text-purple-600 dark:text-purple-400"
          />
          
          <ScoreBar 
            label="Knowledge Graph"
            score={explanation.graphScore}
            icon={Network}
            color="text-blue-600 dark:text-blue-400"
          />
          
          <ScoreBar 
            label="Keyword Matching"
            score={explanation.keywordScore}
            icon={FileKey}
            color="text-orange-600 dark:text-orange-400"
          />
          
          <ScoreBar 
            label="Recency"
            score={explanation.recencyScore}
            icon={TrendingUp}
            color="text-green-600 dark:text-green-400"
          />
        </div>

        <Separator />

        {/* Match Details */}
        <div className="space-y-3">
          {/* Entities */}
          {explanation.matchedEntities.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Network className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Matched Entities</span>
                <Badge variant="secondary" className="text-xs">
                  {explanation.matchedEntities.length}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {explanation.matchedEntities.map((entity, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {entity}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Keywords */}
          {explanation.keywordMatches.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Keyword Matches</span>
                <Badge variant="secondary" className="text-xs">
                  {explanation.keywordMatches.length}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {explanation.keywordMatches.map((match, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    "{match.term}" in {match.field}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-muted p-3 rounded-md text-xs text-muted-foreground">
          <p className="font-medium mb-1">💡 About the scoring:</p>
          <ul className="list-disc list-inside space-y-0.5 ml-1">
            <li><strong>Semantic Search</strong>: Understanding meaning beyond exact words</li>
            <li><strong>Knowledge Graph</strong>: Matching people, topics, and relationships</li>
            <li><strong>Keyword Matching</strong>: Finding exact term occurrences</li>
            <li><strong>Recency</strong>: Prioritizing recent communications</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
