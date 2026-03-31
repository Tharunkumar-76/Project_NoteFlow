import React, { useEffect } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, MarkerType } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Check, FileText } from 'lucide-react';

// Custom Node for Skill Tree
const SkillNode = ({ data }: any) => {
  const { node, index, isCurrent, isCompleted, isUnlocked, isTrailDone, onClick } = data;

  return (
    <div
      onClick={() => (isUnlocked || isTrailDone ? onClick(index) : null)}
      className={`min-w-[250px] max-w-[300px] p-4 rounded-2xl border-2 shadow-lg transition-all
        ${!isUnlocked && !isTrailDone ? 'opacity-50 cursor-not-allowed bg-(--card) border-(--border-color)' :
          isCurrent ? 'bg-(--primary) text-white border-white/30 scale-105 shadow-[0_4px_20px_rgb(59,130,246,0.3)] cursor-pointer' :
          isCompleted || isTrailDone ? 'bg-emerald-500/10 border-emerald-500 text-(--fg) cursor-pointer' :
          'bg-(--card) border-(--primary) text-(--fg) hover:border-(--primary) hover:shadow-[0_4px_15px_rgb(59,130,246,0.2)] cursor-pointer'
        }
      `}
    >
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border shadow-sm
            ${isCurrent ? 'bg-white text-(--primary) border-white/30 font-black' :
              isCompleted || isTrailDone ? 'bg-emerald-500 text-white border-emerald-600' :
              'bg-(--muted) border-(--border-color) text-(--muted-fg)'}
        `}>
          {isCompleted || isTrailDone ? <Check className="w-4 h-4 stroke-3" /> : <span className="text-[13px]">{index + 1}</span>}
        </div>
        <div className="flex-1 min-w-0 py-0.5">
          <span className={`block text-[14px] font-bold line-clamp-2 ${isCurrent ? 'text-white' : 'text-(--fg)'}`}>
            {node.doubt_title}
          </span>
          {node.note && isCurrent && (
            <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-black uppercase tracking-widest bg-white/20 px-2 py-1 rounded text-white">
              <FileText className="w-3 h-3" /> Personal Note
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const nodeTypes = {
  skillNode: SkillNode,
};

function buildNodes(
  trail: any,
  activeStep: number,
  trailProgress: Record<number, number>,
  isTrailDone: boolean,
  changeStep: (step: number) => void,
  isOverview: boolean
) {
  return trail.nodes.map((node: any, i: number) => {
    const isUnlocked = trailProgress[trail.id] !== undefined ? trailProgress[trail.id] >= i : i === 0;
    const isCompletedNode = trailProgress[trail.id] !== undefined ? trailProgress[trail.id] > i : false;
    const isCurrent = !isOverview && activeStep === i;

    const itemsPerRow = 3;
    const row = Math.floor(i / itemsPerRow);
    const col = i % itemsPerRow;
    const xOffset = row % 2 === 0 ? col * 350 : (itemsPerRow - 1 - col) * 350;
    const yOffset = row * 200;

    return {
      id: `node-${i}`,
      type: 'skillNode',
      position: { x: xOffset, y: yOffset },
      data: {
        node,
        index: i,
        isCurrent,
        isCompleted: isCompletedNode,
        isUnlocked,
        isTrailDone,
        onClick: changeStep,
      },
      sourcePosition: row % 2 === 0 ? 'right' : 'left',
      targetPosition: row % 2 === 0 ? 'left' : 'right',
    };
  });
}

function buildEdges(trail: any, trailProgress: Record<number, number>, isTrailDone: boolean) {
  const edges = [];

  for (let i = 0; i < trail.nodes.length - 1; i++) {
    const isCompletedNode = trailProgress[trail.id] !== undefined ? trailProgress[trail.id] > i : false;
    const row = Math.floor(i / 3);
    const nextRow = Math.floor((i + 1) / 3);
    const isUnlocked = trailProgress[trail.id] !== undefined ? trailProgress[trail.id] >= i + 1 : false;
    const stroke = isCompletedNode || isTrailDone ? '#10b981' : (isUnlocked ? '#3b82f6' : 'var(--border-color)');

    edges.push({
      id: `edge-${i}-${i + 1}`,
      source: `node-${i}`,
      target: `node-${i + 1}`,
      sourceHandle: row !== nextRow ? 'bottom' : (row % 2 === 0 ? 'right' : 'left'),
      targetHandle: row !== nextRow ? 'top' : (nextRow % 2 === 0 ? 'left' : 'right'),
      type: 'default',
      animated: isUnlocked && !isCompletedNode && !isTrailDone,
      style: {
        stroke,
        strokeWidth: 3,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
      },
    });
  }

  return edges;
}

export default function TrailFlow({ trail, activeStep, trailProgress, completedTrails, changeStep, isOverview }: any) {
  const isTrailDone = completedTrails.includes(trail.id);
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);

  useEffect(() => {
    setNodes(buildNodes(trail, activeStep, trailProgress, isTrailDone, changeStep, isOverview));
    setEdges(buildEdges(trail, trailProgress, isTrailDone));
  }, [trail, activeStep, trailProgress, isTrailDone, changeStep, isOverview, setNodes, setEdges]);

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '500px' }} className="bg-(--card) rounded-2xl overflow-hidden border border-(--border-color)">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        className="skill-tree-flow"
      >
        <Background color="var(--muted-fg)" gap={16} size={1} />
        <Controls className="bg-(--card) border-(--border-color) fill-(--fg)" />
      </ReactFlow>
    </div>
  );
}
