"use client";

import { useState } from "react";
import GraphRAGChat from "./GraphRAGChat";
import KnowledgeGraphViewer from "./KnowledgeGraphViewer";
import EntityDetails from "./EntityDetails";

export default function AIDashboard() {
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [centerEntityId, setCenterEntityId] = useState<string | null>(null);

  const handleEntityClick = (entityId: string) => {
    setSelectedEntityId(entityId);
  };

  const handleViewInGraph = (entityId: string) => {
    setCenterEntityId(entityId);
    setSelectedEntityId(null);
  };

  return (
    <div className="h-[calc(100vh-12rem)] flex gap-4">
      {/* Chat Panel - 40% width */}
      <div className="w-[40%] flex flex-col">
        <GraphRAGChat onEntityClick={handleEntityClick} />
      </div>

      {/* Graph Visualization Panel - 60% width */}
      <div className="w-[60%] flex">
        <div className="flex-1">
          <KnowledgeGraphViewer
            onNodeClick={handleEntityClick}
            centerEntityId={centerEntityId}
          />
        </div>

        {/* Entity Details Sidebar - overlays on graph when open */}
        {selectedEntityId && (
          <div className="w-[350px] ml-4">
            <EntityDetails
              entityId={selectedEntityId}
              onClose={() => setSelectedEntityId(null)}
              onViewInGraph={handleViewInGraph}
            />
          </div>
        )}
      </div>
    </div>
  );
}
