import type { GraphData } from '@/types/graph';

export const SEED: GraphData = {
  nodes: [
    { id: 'master', title: '修士', type: 'topic', content: { kind: 'page', text: '修士課程関連のメモ。' } },
    { id: 'research', title: '研究', type: 'topic', content: { kind: 'page', text: '' } },
    { id: 'internship', title: 'インターン', type: 'topic', content: { kind: 'page', text: '' } },
    { id: 'job-hunt', title: '就活', type: 'topic', content: { kind: 'page', text: '' } },

    { id: 'thesis', title: '修論テーマ案', type: 'note', content: { kind: 'list', items: [
      { id: 'a1', text: 'グラフベースの知識整理', done: false },
      { id: 'a2', text: '自然言語からのリンク自動抽出', done: false },
    ] } },
    { id: 'paper-list', title: '論文リスト', type: 'note', content: { kind: 'table', headers: ['タイトル', '著者', 'ステータス'], rows: [
      ['Knowledge Graph Survey', 'Hogan et al.', '読了'],
      ['Graph Neural Networks', 'Wu et al.', '未読'],
    ] } },

    { id: 'intern-a', title: '企業A 応募', type: 'task', content: { kind: 'list', items: [
      { id: 'b1', text: 'ES 提出', done: true },
      { id: 'b2', text: '一次面接', done: false },
    ] } },
    { id: 'intern-b', title: '企業B 応募', type: 'task', content: { kind: 'page', text: '' } },

    { id: 'resume', title: '履歴書', type: 'note', content: { kind: 'page', text: '' } },
    { id: 'es', title: 'ES ドラフト', type: 'note', content: { kind: 'page', text: '' } },
  ],
  edges: [
    // ルート同階層を緩く繋ぐ（depth=0 のまま）
    { id: 'r1', source: 'master', target: 'research', kind: 'relates' },
    { id: 'r2', source: 'master', target: 'internship', kind: 'relates' },
    { id: 'r3', source: 'master', target: 'job-hunt', kind: 'relates' },
    { id: 'r4', source: 'internship', target: 'job-hunt', kind: 'relates' },

    // 親子（階層）
    { id: 'p1', source: 'research', target: 'thesis', kind: 'parent' },
    { id: 'p2', source: 'research', target: 'paper-list', kind: 'parent' },
    { id: 'p3', source: 'internship', target: 'intern-a', kind: 'parent' },
    { id: 'p4', source: 'internship', target: 'intern-b', kind: 'parent' },
    { id: 'p5', source: 'job-hunt', target: 'resume', kind: 'parent' },
    { id: 'p6', source: 'job-hunt', target: 'es', kind: 'parent' },

    // 横断的な依存
    { id: 'd1', source: 'thesis', target: 'paper-list', kind: 'depends' },
  ],
};
