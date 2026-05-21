import { create } from 'zustand';
import { ulid } from 'ulid';
import { emptyContent } from '@/types/graph';
import type { EdgeKind, GraphData, GraphNode, NodeContent, NodeType } from '@/types/graph';
import { SEED } from '@/data/seed';

export type Workspace = {
  id: string;
  name: string;
  data: GraphData;
  focusedId: string | null;
};

type State = {
  // ワークスペース管理
  workspaces: Record<string, Workspace>;
  workspaceOrder: string[];
  activeId: string;

  // 互換セレクタ（active workspace の鏡像）
  data: GraphData;
  focusedId: string | null;
  edgeAddFromId: string | null;

  // workspace 操作
  addWorkspace: (name: string) => string;
  removeWorkspace: (id: string) => void;
  renameWorkspace: (id: string, name: string) => void;
  switchWorkspace: (id: string) => void;

  // フォーカス／編集モード
  setFocus: (id: string | null) => void;
  startEdgeAdd: (fromId: string) => void;
  cancelEdgeAdd: () => void;

  // ノード操作
  addChild: (parentId: string, opts?: NodeOpts) => string;
  addSibling: (siblingId: string, opts?: NodeOpts) => string;
  addParent: (childId: string, opts?: NodeOpts) => string;
  addRootNode: (opts?: NodeOpts) => string;
  updateNode: (id: string, patch: Partial<Pick<GraphNode, 'title' | 'type' | 'content'>>) => void;
  deleteNode: (id: string) => void;

  // エッジ操作
  addEdge: (source: string, target: string, kind?: EdgeKind) => void;
  deleteEdge: (id: string) => void;
};

type NodeOpts = { title?: string; type?: NodeType; contentKind?: NodeContent['kind'] };

function getParentIds(data: GraphData, nodeId: string): string[] {
  return data.edges.filter((e) => e.kind === 'parent' && e.target === nodeId).map((e) => e.source);
}

function makeNode(opts?: NodeOpts): GraphNode {
  return {
    id: ulid(),
    title: opts?.title ?? '新しいノード',
    type: opts?.type ?? 'note',
    content: emptyContent(opts?.contentKind ?? 'page'),
  };
}

// 初期ワークスペース（SEED を使う）
const DEFAULT_ID = 'default';
const initialWorkspace: Workspace = {
  id: DEFAULT_ID,
  name: '修士研究',
  data: SEED,
  focusedId: null,
};

/**
 * active workspace に対する部分更新を行うヘルパー。
 * workspaces, data, focusedId を一貫して更新する。
 */
function patchActive(
  s: State,
  update: (w: Workspace) => Partial<Workspace>
): Partial<State> {
  const current = s.workspaces[s.activeId];
  if (!current) return {};
  const patch = update(current);
  const next: Workspace = { ...current, ...patch };
  return {
    workspaces: { ...s.workspaces, [s.activeId]: next },
    data: next.data,
    focusedId: next.focusedId,
  };
}

export const useGraphStore = create<State>((set, get) => ({
  workspaces: { [DEFAULT_ID]: initialWorkspace },
  workspaceOrder: [DEFAULT_ID],
  activeId: DEFAULT_ID,

  data: initialWorkspace.data,
  focusedId: initialWorkspace.focusedId,
  edgeAddFromId: null,

  // === workspace 操作 ===
  addWorkspace: (name) => {
    const id = ulid();
    const newWorkspace: Workspace = {
      id,
      name: name.trim() || '新しいタスク',
      data: { nodes: [], edges: [] },
      focusedId: null,
    };
    set((s) => ({
      workspaces: { ...s.workspaces, [id]: newWorkspace },
      workspaceOrder: [...s.workspaceOrder, id],
      activeId: id,
      data: newWorkspace.data,
      focusedId: null,
      edgeAddFromId: null,
    }));
    return id;
  },

  removeWorkspace: (id) => {
    set((s) => {
      if (s.workspaceOrder.length <= 1) return s; // 最後の 1 つは消させない
      const { [id]: _removed, ...rest } = s.workspaces;
      const newOrder = s.workspaceOrder.filter((wid) => wid !== id);
      const nextActive = s.activeId === id ? newOrder[0] : s.activeId;
      const w = rest[nextActive];
      return {
        workspaces: rest,
        workspaceOrder: newOrder,
        activeId: nextActive,
        data: w.data,
        focusedId: w.focusedId,
        edgeAddFromId: null,
      };
    });
  },

  renameWorkspace: (id, name) => {
    set((s) => {
      const w = s.workspaces[id];
      if (!w) return s;
      return {
        workspaces: { ...s.workspaces, [id]: { ...w, name } },
      };
    });
  },

  switchWorkspace: (id) => {
    set((s) => {
      const w = s.workspaces[id];
      if (!w) return s;
      return {
        activeId: id,
        data: w.data,
        focusedId: w.focusedId,
        edgeAddFromId: null,
      };
    });
  },

  // === フォーカス／編集モード ===
  setFocus: (id) =>
    set((s) => patchActive(s, () => ({ focusedId: id }))),
  startEdgeAdd: (fromId) => set({ edgeAddFromId: fromId }),
  cancelEdgeAdd: () => set({ edgeAddFromId: null }),

  // === ノード操作 ===
  addChild: (parentId, opts) => {
    const node = makeNode(opts);
    set((s) =>
      patchActive(s, (w) => ({
        data: {
          nodes: [...w.data.nodes, node],
          edges: [
            ...w.data.edges,
            { id: ulid(), source: parentId, target: node.id, kind: 'parent' },
          ],
        },
        focusedId: node.id,
      }))
    );
    return node.id;
  },

  addSibling: (siblingId, opts) => {
    const node = makeNode(opts);
    set((s) =>
      patchActive(s, (w) => {
        const parents = getParentIds(w.data, siblingId);
        return {
          data: {
            nodes: [...w.data.nodes, node],
            edges: [
              ...w.data.edges,
              ...parents.map((pid) => ({
                id: ulid(),
                source: pid,
                target: node.id,
                kind: 'parent' as const,
              })),
            ],
          },
          focusedId: node.id,
        };
      })
    );
    return node.id;
  },

  addParent: (childId, opts) => {
    const node = makeNode(opts);
    set((s) =>
      patchActive(s, (w) => ({
        data: {
          nodes: [...w.data.nodes, node],
          edges: [
            ...w.data.edges,
            { id: ulid(), source: node.id, target: childId, kind: 'parent' },
          ],
        },
        focusedId: node.id,
      }))
    );
    return node.id;
  },

  addRootNode: (opts) => {
    const node = makeNode(opts);
    set((s) =>
      patchActive(s, (w) => ({
        data: { nodes: [...w.data.nodes, node], edges: w.data.edges },
        focusedId: node.id,
      }))
    );
    return node.id;
  },

  updateNode: (id, patch) => {
    set((s) =>
      patchActive(s, (w) => ({
        data: {
          ...w.data,
          nodes: w.data.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
        },
      }))
    );
  },

  deleteNode: (id) => {
    set((s) =>
      patchActive(s, (w) => ({
        data: {
          nodes: w.data.nodes.filter((n) => n.id !== id),
          edges: w.data.edges.filter((e) => e.source !== id && e.target !== id),
        },
        focusedId: w.focusedId === id ? null : w.focusedId,
      }))
    );
  },

  // === エッジ操作 ===
  addEdge: (source, target, kind = 'relates') => {
    if (source === target) return;
    set((s) =>
      patchActive(s, (w) => {
        const exists = w.data.edges.some(
          (e) =>
            (e.source === source && e.target === target) ||
            (e.source === target && e.target === source)
        );
        if (exists) return {};
        return {
          data: {
            ...w.data,
            edges: [...w.data.edges, { id: ulid(), source, target, kind }],
          },
        };
      })
    );
    void get();
  },

  deleteEdge: (id) => {
    set((s) =>
      patchActive(s, (w) => ({
        data: { ...w.data, edges: w.data.edges.filter((e) => e.id !== id) },
      }))
    );
  },
}));

export function getNeighborIds(data: GraphData, nodeId: string): Set<string> {
  const ids = new Set<string>([nodeId]);
  for (const e of data.edges) {
    if (e.source === nodeId) ids.add(e.target);
    if (e.target === nodeId) ids.add(e.source);
  }
  return ids;
}
