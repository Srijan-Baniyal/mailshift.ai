"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ZoomIn, ZoomOut, Maximize2, RefreshCw, Search } from 'lucide-react';
import { GraphNetworkData, GraphNode, GraphEdge, EntityType } from '@/types/graph-rag';
import LoadingState from '@/components/ui/LoadingState';

// Dynamically import ForceGraph3D to avoid SSR issues
const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), {
  ssr: false,
  loading: () => <LoadingState variant="spinner" text="Loading graph visualization..." />,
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
    <Card className="h-full flex flex-col shadow-elevated glass-card">
      <CardHeader className="flex-none pb-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <CardTitle className="text-gradient">Knowledge Graph</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleZoomIn} className="hover-lift">
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleZoomOut} className="hover-lift">
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleZoomFit} className="hover-lift">
              <Maximize2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={fetchNetworkData} className="hover-lift">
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
          <div className="absolute inset-0 flex items-center justify-center glass z-10">
            <LoadingState variant="spinner" text="Loading knowledge graph..." />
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
          <ForceGraph3D
            ref={fgRef}
            graphData={filteredData}
            nodeLabel={(node: any) => `${node.name} (${node.type})`}
            nodeColor={(node: any) => node.color || '#999'}
            nodeVal={(node: any) => node.val || 10}
            nodeOpacity={0.9}
            linkLabel={(link: any) => link.label || ''}
            linkWidth={(link: any) => Math.sqrt(link.value || 1)}
            linkColor={() => '#999999'}
            linkOpacity={0.6}
            linkDirectionalParticles={2}
            linkDirectionalParticleWidth={2}
            onNodeClick={handleNodeClick}
            cooldownTicks={100}
            width={undefined}
            height={undefined}
            backgroundColor="rgba(0,0,0,0)"
            showNavInfo={false}
            controlType="orbit"
            enableNodeDrag={true}
            enableNavigationControls={true}
          />
        )}

        {/* Legend */}
        {graphData && !loading && (
          <div className="absolute bottom-4 right-4 glass-card rounded-lg p-3 space-y-2 shadow-elevated">
            <p className="text-xs font-semibold mb-2">Entity Types</p>
            {entityTypes.map(type => (
              <div key={type} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full shadow-sm"
                  style={{ backgroundColor: getTypeColor(type) }}
                />
                <span className="capitalize">{type}</span>
              </div>
            ))}
          </div>
        )}

        {/* Stats */}
        {graphData && !loading && (
          <div className="absolute top-4 left-4 glass-card rounded-lg p-3 space-y-1 shadow-elevated">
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
