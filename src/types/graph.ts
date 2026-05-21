export type NodeType = 'topic' | 'note' | 'task' | 'project';

export type PageContent = {
  kind: 'page';
  text: string;
};

export type ListItem = {
  id: string;
  text: string;
  done: boolean;
};

export type ListContent = {
  kind: 'list';
  items: ListItem[];
};

export type TableContent = {
  kind: 'table';
  headers: string[];
  rows: string[][];
};

export type NodeContent = PageContent | ListContent | TableContent;

export type GraphNode = {
  id: string;
  title: string;
  type: NodeType;
  content: NodeContent;
};

export type EdgeKind = 'relates' | 'parent' | 'depends' | 'mentions';

export type GraphEdge = {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
};

export type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export function emptyContent(kind: NodeContent['kind']): NodeContent {
  if (kind === 'page') return { kind: 'page', text: '' };
  if (kind === 'list') return { kind: 'list', items: [] };
  return { kind: 'table', headers: ['列1', '列2'], rows: [['', '']] };
}
