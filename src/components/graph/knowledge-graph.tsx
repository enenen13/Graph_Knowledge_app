import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import { forceX, forceY } from 'd3-force';
import { useGraphStore, getNeighborIds } from '@/stores/graph-store';
import { computeDepths } from '@/lib/hierarchy';
import { colorForDepth } from '@/lib/colors';
import type { NodeType } from '@/types/graph';

const LEVEL_HEIGHT = 130;

type FGNode = {
  id: string;
  title: string;
  type: NodeType;
  __depth: number;
  x?: number;
  y?: number;
  fy?: number;
  vx?: number;
  vy?: number;
};

type FGLink = {
  id: string;
  kind: string;
  source: string | FGNode;
  target: string | FGNode;
};

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * シャボン玉風ノード。薄い膜、ほぼ透明な中心、虹色の薄い反射。
 */
function drawSoapBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  opacity: number,
  highlight: 'none' | 'focus' | 'edge'
) {
  ctx.save();

  // 1) 外側の淡いハロー
  const halo = ctx.createRadialGradient(x, y, radius * 0.95, x, y, radius * 1.9);
  halo.addColorStop(0, hexToRgba(color, 0.18 * opacity));
  halo.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.9, 0, 2 * Math.PI);
  ctx.fill();

  // 2) シャボン玉の薄い膜：中心はほぼ透明、縁にうっすら色
  const film = ctx.createRadialGradient(x, y, radius * 0.55, x, y, radius);
  film.addColorStop(0, `rgba(255,255,255,${0.03 * opacity})`);
  film.addColorStop(0.7, hexToRgba(color, 0.18 * opacity));
  film.addColorStop(0.92, hexToRgba(color, 0.5 * opacity));
  film.addColorStop(1, `rgba(255,255,255,${0.25 * opacity})`);
  ctx.fillStyle = film;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();

  // 3) 虹色の薄い反射（縁に沿った 5 つのカラーパッチを加算合成）
  const rainbow = ['#ffadc7', '#ffe2a3', '#b6f0ad', '#a8d8ff', '#d6b8ff'];
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < rainbow.length; i++) {
    const angle = -Math.PI * 0.75 + (i / (rainbow.length - 1)) * Math.PI * 0.9;
    const rx = x + Math.cos(angle) * radius * 0.78;
    const ry = y + Math.sin(angle) * radius * 0.78;
    const cgrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, radius * 0.42);
    cgrad.addColorStop(0, hexToRgba(rainbow[i], 0.22 * opacity));
    cgrad.addColorStop(1, hexToRgba(rainbow[i], 0));
    ctx.fillStyle = cgrad;
    ctx.beginPath();
    ctx.arc(rx, ry, radius * 0.42, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // 4) 上部の大きな鏡面反射（薄い）
  const hi = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.42,
    0,
    x - radius * 0.32,
    y - radius * 0.42,
    radius * 0.6
  );
  hi.addColorStop(0, `rgba(255,255,255,${0.55 * opacity})`);
  hi.addColorStop(0.6, `rgba(255,255,255,${0.15 * opacity})`);
  hi.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hi;
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.32,
    y - radius * 0.42,
    radius * 0.5,
    radius * 0.32,
    -0.5,
    0,
    2 * Math.PI
  );
  ctx.fill();

  // 5) 小さい光点
  ctx.fillStyle = `rgba(255,255,255,${0.9 * opacity})`;
  ctx.beginPath();
  ctx.arc(x - radius * 0.45, y - radius * 0.5, radius * 0.1, 0, 2 * Math.PI);
  ctx.fill();

  // 6) 縁の薄い輪郭（シャボン玉の境界）
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * opacity})`;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.stroke();

  // 7) フォーカス／エッジモード時の強い縁
  if (highlight !== 'none') {
    ctx.strokeStyle =
      highlight === 'edge'
        ? `rgba(122,162,247,${0.95 * opacity})`
        : `rgba(255,255,255,${0.85 * opacity})`;
    ctx.lineWidth = highlight === 'edge' ? 2.6 : 2.0;
    ctx.beginPath();
    ctx.arc(x, y, radius + 1.5, 0, 2 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

export function KnowledgeGraph() {
  const data = useGraphStore((s) => s.data);
  const focusedId = useGraphStore((s) => s.focusedId);
  const edgeAddFromId = useGraphStore((s) => s.edgeAddFromId);
  const setFocus = useGraphStore((s) => s.setFocus);
  const addEdge = useGraphStore((s) => s.addEdge);
  const cancelEdgeAdd = useGraphStore((s) => s.cancelEdgeAdd);
  const deleteEdge = useGraphStore((s) => s.deleteEdge);

  const fgRef = useRef<ForceGraphMethods<FGNode, FGLink> | undefined>(undefined);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const nodesCache = useRef<Map<string, FGNode>>(new Map());

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const depths = useMemo(() => computeDepths(data), [data]);
  const maxDepth = useMemo(() => {
    let m = 0;
    for (const v of depths.values()) if (v > m) m = v;
    return m;
  }, [depths]);

  const visibleIds = useMemo(() => {
    if (!focusedId) return null;
    return getNeighborIds(data, focusedId);
  }, [data, focusedId]);

  const graphData = useMemo(() => {
    const cache = nodesCache.current;
    const nextIds = new Set(data.nodes.map((n) => n.id));
    for (const k of Array.from(cache.keys())) {
      if (!nextIds.has(k)) cache.delete(k);
    }
    const nodes: FGNode[] = data.nodes.map((n) => {
      const d = depths.get(n.id) ?? 0;
      const prev = cache.get(n.id);
      if (prev) {
        prev.title = n.title;
        prev.type = n.type;
        prev.__depth = d;
        return prev;
      }
      const created: FGNode = { id: n.id, title: n.title, type: n.type, __depth: d };
      cache.set(n.id, created);
      return created;
    });
    const links: FGLink[] = data.edges.map((e) => ({
      id: e.id,
      kind: e.kind,
      source: e.source,
      target: e.target,
    }));
    return { nodes, links };
  }, [data, depths]);

  // 縦階層レイアウト: depth に応じた y 座標へ穏やかに引き寄せる
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    const half = (maxDepth * LEVEL_HEIGHT) / 2;
    fg.d3Force(
      'y',
      forceY<FGNode>()
        .y((n) => n.__depth * LEVEL_HEIGHT - half)
        .strength(0.35)
    );
    fg.d3Force('x', forceX<FGNode>().x(0).strength(0.03));
    const charge = fg.d3Force('charge') as
      | undefined
      | { strength: (v: number) => unknown };
    if (charge && typeof charge.strength === 'function') charge.strength(-220);
    fg.d3ReheatSimulation();
  }, [maxDepth, graphData]);

  const handleNodeClick = useCallback(
    (node: FGNode) => {
      const id = node.id;
      if (edgeAddFromId) {
        if (edgeAddFromId !== id) addEdge(edgeAddFromId, id, 'relates');
        cancelEdgeAdd();
        setFocus(id);
        return;
      }
      const next = focusedId === id ? null : id;
      setFocus(next);
      if (next && node.x !== undefined && node.y !== undefined && fgRef.current) {
        fgRef.current.centerAt(node.x, node.y, 700);
        fgRef.current.zoom(2.2, 700);
      } else if (!next && fgRef.current) {
        fgRef.current.zoomToFit(700, 100);
      }
    },
    [edgeAddFromId, focusedId, addEdge, cancelEdgeAdd, setFocus]
  );

  const handleLinkClick = useCallback(
    (link: FGLink) => {
      if (confirm('このリンクを削除しますか？')) deleteEdge(link.id);
    },
    [deleteEdge]
  );

  const handleBackground = useCallback(() => {
    if (edgeAddFromId) cancelEdgeAdd();
    else setFocus(null);
  }, [edgeAddFromId, cancelEdgeAdd, setFocus]);

  const handleEngineStop = useCallback(() => {
    if (fgRef.current && !focusedId) fgRef.current.zoomToFit(600, 100);
  }, [focusedId]);

  return (
    <ForceGraph2D
      ref={fgRef}
      width={size.w}
      height={size.h}
      graphData={graphData}
      backgroundColor="#0a0c12"
      cooldownTicks={100}
      d3AlphaDecay={0.03}
      d3VelocityDecay={0.55}
      onEngineStop={handleEngineStop}
      linkColor={(l) => {
        const link = l as FGLink;
        const s = typeof link.source === 'string' ? link.source : link.source.id;
        const t = typeof link.target === 'string' ? link.target : link.target.id;
        const visible = !visibleIds || (visibleIds.has(s) && visibleIds.has(t));
        if (!visible) return 'rgba(80,86,96,0.04)';
        if (link.kind === 'parent') return 'rgba(170,190,230,0.5)';
        return 'rgba(190,160,230,0.35)';
      }}
      linkWidth={(l) => ((l as FGLink).kind === 'parent' ? 1.6 : 1.0)}
      nodeRelSize={7}
      nodePointerAreaPaint={(node, color, ctx) => {
        const n = node as FGNode & { x?: number; y?: number };
        if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) return;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(n.x as number, n.y as number, 14, 0, 2 * Math.PI);
        ctx.fill();
      }}
      nodeCanvasObject={(node, ctx, scale) => {
        const n = node as FGNode & { x?: number; y?: number };
        if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) return;
        const nx = n.x as number;
        const ny = n.y as number;
        const isVisible = !visibleIds || visibleIds.has(n.id);
        const opacity = isVisible ? 1 : 0.08;
        const isFocus = focusedId === n.id;
        const isEdgeSource = edgeAddFromId === n.id;
        // depth に応じてサイズが穏やかに小さくなる：0=14, 1=11.5, 2=9, 3=6.5, 4+=6
        const baseRadius = Math.max(6, 14 - n.__depth * 2.5);
        const radius = isFocus || isEdgeSource ? baseRadius + 3 : baseRadius;

        drawSoapBubble(
          ctx,
          nx,
          ny,
          radius,
          colorForDepth(n.__depth),
          opacity,
          isEdgeSource ? 'edge' : isFocus ? 'focus' : 'none'
        );

        if (isVisible) {
          const fontSize = 11.5 / Math.max(0.7, scale * 0.9);
          ctx.font = `600 ${fontSize}px -apple-system, "Hiragino Sans", "Yu Gothic UI", sans-serif`;
          ctx.fillStyle = 'rgba(230,232,238,0.95)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 4;
          ctx.fillText(n.title, nx, ny + radius + 5);
          ctx.shadowBlur = 0;
        }
      }}
      onNodeClick={handleNodeClick}
      onLinkClick={handleLinkClick}
      onBackgroundClick={handleBackground}
    />
  );
}
