'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Network, Loader2, ZoomIn, ZoomOut, Maximize, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

// Dynamically import the graph library to avoid SSR issues
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

export default function KnowledgeGraphExplorer() {
  const [graphData, setGraphData] = useState<{ nodes: any[], links: any[] }>({ nodes: [], links: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [hoverNode, setHoverNode] = useState<any>(null);
  const graphRef = useRef<any>(null);
  const { showToast } = useToast();

  useEffect(() => {
    async function fetchGraph() {
      try {
        const res = await fetch('/api/admin/graph/data');
        if (!res.ok) throw new Error('Failed to load graph network');
        const data = await res.json();
        setGraphData(data);
      } catch (err: any) {
        showToast('error', err.message);
      } finally {
        setIsLoading(false);
      }
    }
    fetchGraph();
  }, [showToast]);

  const handleNodeClick = useCallback(
    (node: any) => {
      if (graphRef.current) {
         // Aim at node from outside it
         const distance = 100;
         const distRatio = 1 + distance/Math.hypot(node.x, node.y, node.z);
         graphRef.current.centerAt(node.x, node.y, 1000);
         graphRef.current.zoom(8, 2000);
      }
    },
    [graphRef]
  );

  const colors = ['#3b82f6', '#8b5cf6', '#ef4444', '#10b981', '#f59e0b', '#6366f1'];
  const getGroupColor = (group: string) => {
     let hash = 0;
     for (let i = 0; i < group.length; i++) hash = group.charCodeAt(i) + ((hash << 5) - hash);
     return colors[Math.abs(hash) % colors.length];
  };

  if (isLoading) {
    return (
       <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
          <p className="font-bold tracking-tight">Mapping Subject Ontology...</p>
       </div>
    );
  }

  return (
    <div className="fade-in max-w-7xl h-[calc(100vh-8rem)] flex flex-col space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
             <Network className="w-8 h-8 text-indigo-500" />
             Knowledge Graph Explorer
          </h1>
          <p className="text-(--muted-fg)">Visual map of curriculum prerequisites and related subjects.</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1 shadow-sm shrink-0">
           <button onClick={() => graphRef.current?.zoom(graphRef.current?.zoom() * 1.5, 400)} className="p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-lg transition-colors">
             <ZoomIn className="w-5 h-5" />
           </button>
           <button onClick={() => graphRef.current?.zoom(graphRef.current?.zoom() / 1.5, 400)} className="p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-lg transition-colors">
             <ZoomOut className="w-5 h-5" />
           </button>
           <div className="w-px h-6 bg-slate-200 mx-1" />
           <button onClick={() => graphRef.current?.zoomToFit(400, 50)} className="p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 rounded-lg transition-colors">
             <Maximize className="w-5 h-5" />
           </button>
        </div>
      </div>

      <div className="flex-1 relative bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-inner group">
         {graphData.nodes.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
               <AlertCircle className="w-12 h-12 mb-4 text-slate-300" />
               <p className="font-medium">No subjects found to map.</p>
            </div>
         ) : (
            <ForceGraph2D
              ref={graphRef}
              graphData={graphData}
              nodeLabel="name"
              nodeColor={(node: any) => getGroupColor(node.group)}
              nodeRelSize={4}
              nodeVal={(node: any) => Math.sqrt(node.val) * 2} // Size by enrollment
              linkColor={() => 'rgba(148, 163, 184, 0.4)'}
              linkWidth={(link: any) => link.type === 'PREREQUISITE' ? 2 : 1}
              linkDirectionalParticles={2}
              linkDirectionalParticleSpeed={(d: any) => d.type === 'PREREQUISITE' ? 0.005 : 0}
              onNodeHover={setHoverNode}
              onNodeClick={handleNodeClick}
              cooldownTicks={100}
              d3VelocityDecay={0.3}
              width={1600}
              height={800} // Approximate static size, since auto-resize requires rigorous hook setup
            />
         )}

         {/* Hover Tooltip Overlay */}
         {hoverNode && (
            <div className="absolute bottom-6 left-6 glass-card p-4 rounded-xl border border-slate-200/50 shadow-xl max-w-sm pointer-events-none animate-in fade-in slide-in-from-bottom-2">
               <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full mt-1.5" style={{ backgroundColor: getGroupColor(hoverNode.group) }} />
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg leading-tight">{hoverNode.name}</h3>
                    <p className="font-mono text-xs font-bold text-indigo-500 mt-1 mb-2">[{hoverNode.code}]</p>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                       <span className="bg-slate-100 px-2 py-1 rounded-md">{hoverNode.group}</span>
                       <span>{hoverNode.val} Enrollments</span>
                    </div>
                  </div>
               </div>
            </div>
         )}
         
         <div className="absolute top-4 left-4 flex flex-col gap-1 pointer-events-none">
            <div className="px-3 py-1.5 bg-white/80 backdrop-blur-md rounded-lg shadow-sm border border-slate-200/50 text-[10px] font-bold text-slate-500 tracking-wider uppercase">
               Nodes: {graphData.nodes.length}
            </div>
            <div className="px-3 py-1.5 bg-white/80 backdrop-blur-md rounded-lg shadow-sm border border-slate-200/50 text-[10px] font-bold text-slate-500 tracking-wider uppercase">
               Edges: {graphData.links.length}
            </div>
         </div>
      </div>
    </div>
  );
}
