"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ZoomIn, ZoomOut, Maximize2, RefreshCw, Search } from 'lucide-react';
import { GraphNetworkData, GraphNode, GraphEdge, EntityType } from '@/types/graph-rag';

// Dynamically import ForceGraph2D to avoid SSR issues
const ForceGraph2D = dynamic(() => import('react-force-graph').then((mod) => mod.ForceGraph2D), {
  ssr: false,
});

interface KnowledgeGraphViewerProps {
  onNodeClick?: (nodeId: string) => void;
  centerEntityId?: string | null;
}

export default function KnowledgeGraphViewer({ onNodeClick, centerEntityId }: KnowledgeGraphViewerProps) {
  const [graphData, setGraphData] = useState<{ nodes: any[]; links: any[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<EntityType[]>([]);
  const fgRef = useRef<any>("");

  useEffect(() => {
    fetchNetworkData();
  }, [centerEntityId, selectedTypes]);

  const fetchNetworkData = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (centerEntityId) {
        params.append('entityId', centerEntityId);
        params.append('depth', '2');
      }
      if (selectedTypes.length > 0) {
        params.append('types', selectedTypes.join(','));
      }
      params.append('limit', '100');
      params.append('minStrength', '0.1');

      const response = await fetch(`/api/graph-rag/network?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        const networkData: GraphNetworkData = data.data;
        
        // Transform data for react-force-graph
        const transformedData = {
          nodes: networkData.nodes.map(node => ({
            id: node.id,
            name: node.label,
            type: node.type,
            val: node.size || 15,
            color: node.color,
            ...node.properties,
          })),
          links: networkData.edges.map(edge => ({
            source: edge.source,
            target: edge.target,
            label: edge.label || edge.type,
            value: edge.weight * 10, // Scale for visualization
            type: edge.type,
          })),
        };

        setGraphData(transformedData);
      } else {
        setError(data.error || 'Failed to load network data');
      }
    } catch (err) {
      setError('An error occurred while loading the graph');
      console.error('Error fetching network:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNodeClick = useCallback((node: any) => {
    if (onNodeClick) {
      onNodeClick(node.id);
    }
  }, [onNodeClick]);

  const handleZoomIn = () => {
    if (fgRef.current) {
      fgRef.current.zoom(fgRef.current.zoom() * 1.3, 400);
    }
  };

  const handleZoomOut = () => {
    if (fgRef.current) {
      fgRef.current.zoom(fgRef.current.zoom() / 1.3, 400);
    }
  };

  const handleZoomFit = () => {
    if (fgRef.current) {
      fgRef.current.zoomToFit(400, 50);
    }
  };

  const toggleEntityType = (type: EntityType) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const entityTypes: EntityType[] = ['person', 'organization', 'topic', 'project', 'location', 'event'];

  const getTypeColor = (type: EntityType) => {
    const colors: Record<EntityType, string> = {
      person: '#3b82f6',
      organization: '#8b5cf6',
      topic: '#10b981',
      project: '#f59e0b',
      location: '#ef4444',
      event: '#ec4899',
    };
    return colors[type];
  };

  // Filter nodes by search term
  const filteredData = graphData && searchTerm
    ? {
        nodes: graphData.nodes.filter(node =>
          node.name.toLowerCase().includes(searchTerm.toLowerCase())
        ),
        links: graphData.links.filter(link => {
          const sourceInFiltered = graphData.nodes.some(
            n => n.id === link.source && n.name.toLowerCase().includes(searchTerm.toLowerCase())
          );
          const targetInFiltered = graphData.nodes.some(
            n => n.id === link.target && n.name.toLowerCase().includes(searchTerm.toLowerCase())
          );
          return sourceInFiltered || targetInFiltered;
        }),
      }
    : graphData;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-none pb-4">
        <div className="flex items-center justify-between">
          <CardTitle>Knowledge Graph</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleZoomIn}>
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleZoomOut}>
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleZoomFit}>
              <Maximize2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={fetchNetworkData}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3 mt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search entities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Entity Type Filters */}
          <div className="flex flex-wrap gap-2">
            {entityTypes.map(type => (
              <Badge
                key={type}
                variant={selectedTypes.includes(type) ? 'default' : 'outline'}
                className="cursor-pointer hover:opacity-80 transition-opacity"
                style={
                  selectedTypes.includes(type)
                    ? { backgroundColor: getTypeColor(type), borderColor: getTypeColor(type) }
                    : {}
                }
                onClick={() => toggleEntityType(type)}
              >
                {type}
              </Badge>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden p-0 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">Loading network...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-background z-10">
            <div className="text-center space-y-3 p-6">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchNetworkData}>
                Retry
              </Button>
            </div>
          </div>
        )}

        {filteredData && !loading && (
          <ForceGraph2D
            ref={fgRef}
            graphData={filteredData}
            nodeLabel={(node: any) => `${node.name} (${node.type})`}
            nodeColor={(node: any) => node.color || '#999'}
            nodeVal={(node: any) => node.val || 10}
            nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
              const label = node.name;
              const fontSize = 12 / globalScale;
              ctx.font = `${fontSize}px Sans-Serif`;
              const textWidth = ctx.measureText(label).width;
              const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.4);

              // Draw node circle
              ctx.beginPath();
              ctx.arc(node.x, node.y, node.val || 5, 0, 2 * Math.PI, false);
              ctx.fillStyle = node.color || '#999';
              ctx.fill();

              // Draw label background
              ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
              ctx.fillRect(
                node.x - bckgDimensions[0] / 2,
                node.y + (node.val || 5) + 2,
                bckgDimensions[0],
                bckgDimensions[1]
              );

              // Draw label text
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#fff';
              ctx.fillText(
                label,
                node.x,
                node.y + (node.val || 5) + 2 + bckgDimensions[1] / 2
              );
            }}
            linkLabel={(link: any) => link.label || ''}
            linkWidth={(link: any) => Math.sqrt(link.value || 1)}
            linkColor={() => '#999'}
            linkDirectionalParticles={2}
            linkDirectionalParticleWidth={2}
            onNodeClick={handleNodeClick}
            cooldownTicks={100}
            onEngineStop={() => fgRef.current?.zoomToFit(400, 50)}
            width={undefined}
            height={undefined}
          />
        )}

        {/* Legend */}
        {graphData && !loading && (
          <div className="absolute bottom-4 right-4 bg-background/95 border rounded-lg p-3 space-y-2">
            <p className="text-xs font-semibold mb-2">Entity Types</p>
            {entityTypes.map(type => (
              <div key={type} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: getTypeColor(type) }}
                />
                <span className="capitalize">{type}</span>
              </div>
            ))}
          </div>
        )}

        {/* Stats */}
        {graphData && !loading && (
          <div className="absolute top-4 left-4 bg-background/95 border rounded-lg p-3 space-y-1">
            <p className="text-xs font-semibold">Network Stats</p>
            <p className="text-xs text-muted-foreground">
              Nodes: {filteredData?.nodes.length || 0}
            </p>
            <p className="text-xs text-muted-foreground">
              Edges: {filteredData?.links.length || 0}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
