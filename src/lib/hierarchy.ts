import type { GraphData } from '@/types/graph';

/**
 * 全 parent エッジから静的な depth（ルート=0）を計算する。
 * フォーカスがないときの初期レイアウトに使う。
 */
export function computeDepths(data: GraphData): Map<string, number> {
  const parents = new Map<string, string[]>();
  for (const e of data.edges) {
    if (e.kind !== 'parent') continue;
    if (!parents.has(e.target)) parents.set(e.target, []);
    parents.get(e.target)!.push(e.source);
  }

  const depth = new Map<string, number>();
  const visiting = new Set<string>();

  function visit(id: string): number {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const ps = parents.get(id);
    const d = !ps || ps.length === 0 ? 0 : Math.max(...ps.map(visit)) + 1;
    visiting.delete(id);
    depth.set(id, d);
    return d;
  }

  for (const n of data.nodes) visit(n.id);
  return depth;
}

/**
 * フォーカス中ノードを 0 として、そこからの距離（hop 数）を計算する。
 * - parent: source(親)→target(子) のみ「外側へ」距離 +1
 * - relates / depends: 双方向で距離 +1
 * 到達できないノードは Infinity を返す（フェードアウト対象）
 */
export function computeFocusDepths(
  data: GraphData,
  focusedId: string
): Map<string, number> {
  const depth = new Map<string, number>();
  depth.set(focusedId, 0);
  let frontier = [focusedId];

  while (frontier.length > 0) {
    const next: string[] = [];
    for (const id of frontier) {
      const d = depth.get(id)!;
      for (const e of data.edges) {
        // parent: 子方向(外側へ)
        if (e.kind === 'parent' && e.source === id) {
          if (!depth.has(e.target)) {
            depth.set(e.target, d + 1);
            next.push(e.target);
          }
          continue;
        }
        // parent: 親方向(自分の上の階層) は同じ深さ扱いではなく、距離 +1
        if (e.kind === 'parent' && e.target === id) {
          if (!depth.has(e.source)) {
            depth.set(e.source, d + 1);
            next.push(e.source);
          }
          continue;
        }
        // relates / depends: 双方向
        if (e.kind === 'relates' || e.kind === 'depends' || e.kind === 'mentions') {
          if (e.source === id && !depth.has(e.target)) {
            depth.set(e.target, d + 1);
            next.push(e.target);
          } else if (e.target === id && !depth.has(e.source)) {
            depth.set(e.source, d + 1);
            next.push(e.source);
          }
        }
      }
    }
    frontier = next;
  }

  // 到達できないノードは Infinity（表示しない）
  for (const n of data.nodes) {
    if (!depth.has(n.id)) depth.set(n.id, Infinity);
  }
  return depth;
}
