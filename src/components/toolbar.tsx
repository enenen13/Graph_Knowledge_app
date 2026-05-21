import { useEffect } from 'react';
import { useGraphStore } from '@/stores/graph-store';

export function Toolbar() {
  const focusedId = useGraphStore((s) => s.focusedId);
  const edgeAddFromId = useGraphStore((s) => s.edgeAddFromId);
  const data = useGraphStore((s) => s.data);
  const addChild = useGraphStore((s) => s.addChild);
  const addRootNode = useGraphStore((s) => s.addRootNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const startEdgeAdd = useGraphStore((s) => s.startEdgeAdd);
  const cancelEdgeAdd = useGraphStore((s) => s.cancelEdgeAdd);

  // ワークスペース
  const workspaces = useGraphStore((s) => s.workspaces);
  const workspaceOrder = useGraphStore((s) => s.workspaceOrder);
  const activeId = useGraphStore((s) => s.activeId);
  const switchWorkspace = useGraphStore((s) => s.switchWorkspace);
  const addWorkspace = useGraphStore((s) => s.addWorkspace);
  const removeWorkspace = useGraphStore((s) => s.removeWorkspace);
  const renameWorkspace = useGraphStore((s) => s.renameWorkspace);

  const focused = focusedId ? data.nodes.find((n) => n.id === focusedId) : null;
  const edgeFrom = edgeAddFromId ? data.nodes.find((n) => n.id === edgeAddFromId) : null;
  const activeWorkspace = workspaces[activeId];
  const canRemoveWorkspace = workspaceOrder.length > 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && edgeAddFromId) cancelEdgeAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [edgeAddFromId, cancelEdgeAdd]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 12,
        left: 12,
        padding: '10px 14px',
        background: 'rgba(20,24,32,0.88)',
        border: '1px solid #2a2f3a',
        borderRadius: 10,
        backdropFilter: 'blur(8px)',
        minWidth: 280,
        maxWidth: 360,
      }}
    >
      <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 4 }}>タスクセット</div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 8 }}>
        <select
          value={activeId}
          onChange={(e) => switchWorkspace(e.target.value)}
          style={{
            ...selectStyle,
            flex: 1,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {workspaceOrder.map((id) => (
            <option key={id} value={id}>
              {workspaces[id]?.name ?? id}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            const name = prompt('新しいタスクセットの名前', '');
            if (name && name.trim()) addWorkspace(name.trim());
          }}
          style={iconBtn}
          title="新しいタスクセットを追加"
        >
          ＋
        </button>
        <button
          onClick={() => {
            if (!activeWorkspace) return;
            const name = prompt('タスクセットの名前を変更', activeWorkspace.name);
            if (name && name.trim()) renameWorkspace(activeId, name.trim());
          }}
          style={iconBtn}
          title="名前を変更"
        >
          ✎
        </button>
        <button
          onClick={() => {
            if (!activeWorkspace || !canRemoveWorkspace) return;
            if (confirm(`タスクセット「${activeWorkspace.name}」を削除しますか？`)) {
              removeWorkspace(activeId);
            }
          }}
          disabled={!canRemoveWorkspace}
          style={canRemoveWorkspace ? iconBtnDanger : iconBtnDisabled}
          title={canRemoveWorkspace ? '削除' : '最後のタスクセットは削除できません'}
        >
          🗑
        </button>
      </div>

      <div
        style={{
          fontSize: 11,
          opacity: 0.55,
          paddingTop: 6,
          borderTop: '1px solid #2a2f3a',
          marginTop: 2,
        }}
      >
        {focused
          ? `選択中: ${focused.title}`
          : 'ノードをクリックすると関連を絞り込み'}
      </div>

      <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            if (focused) addChild(focused.id, { type: 'note', contentKind: 'page' });
            else addRootNode({ type: 'topic', contentKind: 'page' });
          }}
          style={btn}
          title={focused ? '選択中ノードの子として追加' : 'ルートノードを追加'}
        >
          ＋ノード
        </button>
        <button
          onClick={() => {
            if (focused && confirm(`「${focused.title}」を削除しますか？`)) {
              deleteNode(focused.id);
            }
          }}
          disabled={!focused}
          style={focused ? dangerBtn : btnDisabled}
          title="選択中のノードを削除"
        >
          −ノード
        </button>
        <button
          onClick={() => {
            if (edgeAddFromId) cancelEdgeAdd();
            else if (focused) startEdgeAdd(focused.id);
          }}
          disabled={!focused && !edgeAddFromId}
          style={
            edgeAddFromId
              ? activeBtn
              : focused
                ? btn
                : btnDisabled
          }
          title={edgeAddFromId ? 'リンクモード中（Escでキャンセル）' : 'リンクを追加（次にクリックするノードと接続）'}
        >
          {edgeAddFromId ? '⛔ リンク中…' : '🔗 リンク追加'}
        </button>
      </div>

      {edgeFrom && (
        <div
          style={{
            marginTop: 8,
            padding: '6px 8px',
            background: 'rgba(122,162,247,0.12)',
            border: '1px solid rgba(122,162,247,0.4)',
            borderRadius: 6,
            fontSize: 11,
          }}
        >
          「{edgeFrom.title}」とリンクするノードをクリック（Esc/背景クリックでキャンセル）
        </div>
      )}

      <div
        style={{
          marginTop: 10,
          paddingTop: 8,
          borderTop: '1px solid #2a2f3a',
          fontSize: 10,
          opacity: 0.5,
        }}
      >
        エッジクリックで削除・右パネルで内容編集
      </div>
    </div>
  );
}

const btn: React.CSSProperties = {
  fontSize: 12,
  padding: '5px 10px',
};

const btnDisabled: React.CSSProperties = {
  ...btn,
  opacity: 0.4,
  cursor: 'not-allowed',
};

const dangerBtn: React.CSSProperties = {
  ...btn,
  borderColor: '#7a3540',
  color: '#ff8a98',
};

const activeBtn: React.CSSProperties = {
  ...btn,
  background: 'rgba(122,162,247,0.2)',
  borderColor: '#7aa2f7',
  color: '#cfd6e6',
};

const selectStyle: React.CSSProperties = {
  background: '#0e1118',
  color: '#e6e8ee',
  border: '1px solid #2a2f3a',
  borderRadius: 6,
  padding: '5px 8px',
  fontSize: 12,
};

const iconBtn: React.CSSProperties = {
  width: 30,
  height: 30,
  padding: 0,
  fontSize: 14,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const iconBtnDisabled: React.CSSProperties = {
  ...iconBtn,
  opacity: 0.35,
  cursor: 'not-allowed',
};

const iconBtnDanger: React.CSSProperties = {
  ...iconBtn,
  borderColor: '#7a3540',
};
