import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGraphStore } from '@/stores/graph-store';
import type { NodeContent, NodeType } from '@/types/graph';
import { ContentEditor } from '@/components/content-editor';

const TYPE_LABEL: Record<NodeType, string> = {
  topic: 'トピック',
  note: 'ノート',
  task: 'タスク',
  project: 'プロジェクト',
};

const CONTENT_LABEL: Record<NodeContent['kind'], string> = {
  page: 'ページ',
  list: 'リスト',
  table: 'テーブル',
};

export function NodePanel() {
  const focusedId = useGraphStore((s) => s.focusedId);
  const data = useGraphStore((s) => s.data);
  const updateNode = useGraphStore((s) => s.updateNode);
  const addChild = useGraphStore((s) => s.addChild);
  const addSibling = useGraphStore((s) => s.addSibling);
  const addParent = useGraphStore((s) => s.addParent);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const setFocus = useGraphStore((s) => s.setFocus);

  const node = useMemo(
    () => (focusedId ? data.nodes.find((n) => n.id === focusedId) : null),
    [focusedId, data.nodes]
  );

  const [pendingKind, setPendingKind] = useState<NodeContent['kind']>('page');
  const [pendingType, setPendingType] = useState<NodeType>('note');

  return (
    <AnimatePresence>
      {node && (
        <motion.div
          key={node.id}
          initial={{ opacity: 0, x: 380 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 380 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            bottom: 12,
            width: 380,
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(20,24,32,0.92)',
            border: '1px solid #2a2f3a',
            borderRadius: 10,
            backdropFilter: 'blur(10px)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #2a2f3a' }}>
            <div style={{ fontSize: 10, opacity: 0.55, textTransform: 'uppercase', letterSpacing: 1 }}>
              {TYPE_LABEL[node.type]} ・ {CONTENT_LABEL[node.content.kind]}
            </div>
            <input
              value={node.title}
              onChange={(e) => updateNode(node.id, { title: e.target.value })}
              style={{
                marginTop: 6,
                width: '100%',
                background: 'transparent',
                color: '#e6e8ee',
                border: 'none',
                outline: 'none',
                fontSize: 18,
                fontWeight: 600,
              }}
            />

            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <select
                value={node.type}
                onChange={(e) => updateNode(node.id, { type: e.target.value as NodeType })}
                style={selectStyle}
              >
                {Object.entries(TYPE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <select
                value={node.content.kind}
                onChange={(e) => {
                  const kind = e.target.value as NodeContent['kind'];
                  if (kind === node.content.kind) return;
                  if (
                    confirm(
                      `コンテンツを「${CONTENT_LABEL[kind]}」に変更すると、現在の内容がリセットされます。よろしいですか？`
                    )
                  ) {
                    const empty: NodeContent =
                      kind === 'page'
                        ? { kind: 'page', text: '' }
                        : kind === 'list'
                          ? { kind: 'list', items: [] }
                          : { kind: 'table', headers: ['列1', '列2'], rows: [['', '']] };
                    updateNode(node.id, { content: empty });
                  }
                }}
                style={selectStyle}
              >
                <option value="page">ページ</option>
                <option value="list">リスト</option>
                <option value="table">テーブル</option>
              </select>
            </div>
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid #2a2f3a',
              background: 'rgba(255,255,255,0.02)',
            }}
          >
            <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 6 }}>
              新しいノードを作成
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={pendingType}
                onChange={(e) => setPendingType(e.target.value as NodeType)}
                style={selectStyle}
                aria-label="新規ノードの種別"
              >
                {Object.entries(TYPE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <select
                value={pendingKind}
                onChange={(e) => setPendingKind(e.target.value as NodeContent['kind'])}
                style={selectStyle}
                aria-label="新規ノードのコンテンツ"
              >
                <option value="page">ページ</option>
                <option value="list">リスト</option>
                <option value="table">テーブル</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button
                onClick={() => addParent(node.id, { type: pendingType, contentKind: pendingKind })}
                style={primaryBtn}
                title="このノードの新しい親として追加"
              >
                ＋ 親
              </button>
              <button
                onClick={() => addSibling(node.id, { type: pendingType, contentKind: pendingKind })}
                style={primaryBtn}
                title="このノードと同じ親を持つノードを追加"
              >
                ＋ 同階層
              </button>
              <button
                onClick={() => addChild(node.id, { type: pendingType, contentKind: pendingKind })}
                style={primaryBtn}
                title="このノードの子として追加"
              >
                ＋ 子
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '12px 14px' }}>
            <ContentEditor
              content={node.content}
              onChange={(next) => updateNode(node.id, { content: next })}
            />
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderTop: '1px solid #2a2f3a',
              display: 'flex',
              gap: 8,
              justifyContent: 'space-between',
            }}
          >
            <button onClick={() => setFocus(null)}>閉じる</button>
            <button
              onClick={() => {
                if (confirm(`「${node.title}」を削除しますか？`)) deleteNode(node.id);
              }}
              style={{ borderColor: '#7a3540', color: '#ff8a98' }}
            >
              削除
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const selectStyle: React.CSSProperties = {
  background: '#0e1118',
  color: '#e6e8ee',
  border: '1px solid #2a2f3a',
  borderRadius: 5,
  padding: '4px 8px',
  fontSize: 12,
};

const primaryBtn: React.CSSProperties = {
  flex: 1,
  background: '#1e2638',
  borderColor: '#3b4a6a',
  color: '#cfd6e6',
  fontWeight: 600,
  fontSize: 12,
};
