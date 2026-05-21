import { ulid } from 'ulid';
import type {
  ListContent,
  NodeContent,
  PageContent,
  TableContent,
} from '@/types/graph';

type Props = {
  content: NodeContent;
  onChange: (next: NodeContent) => void;
};

export function ContentEditor({ content, onChange }: Props) {
  if (content.kind === 'page') return <PageEditor content={content} onChange={onChange} />;
  if (content.kind === 'list') return <ListEditor content={content} onChange={onChange} />;
  return <TableEditor content={content} onChange={onChange} />;
}

function PageEditor({
  content,
  onChange,
}: {
  content: PageContent;
  onChange: (n: NodeContent) => void;
}) {
  return (
    <textarea
      value={content.text}
      onChange={(e) => onChange({ kind: 'page', text: e.target.value })}
      placeholder="ここに自由にメモを書く..."
      style={{
        width: '100%',
        minHeight: 160,
        background: '#0e1118',
        color: '#e6e8ee',
        border: '1px solid #2a2f3a',
        borderRadius: 6,
        padding: 10,
        fontFamily: 'inherit',
        fontSize: 13,
        resize: 'vertical',
      }}
    />
  );
}

function ListEditor({
  content,
  onChange,
}: {
  content: ListContent;
  onChange: (n: NodeContent) => void;
}) {
  const update = (next: ListContent['items']) => onChange({ kind: 'list', items: next });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {content.items.map((item, idx) => (
        <div key={item.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={item.done}
            onChange={(e) => {
              const next = [...content.items];
              next[idx] = { ...item, done: e.target.checked };
              update(next);
            }}
          />
          <input
            value={item.text}
            onChange={(e) => {
              const next = [...content.items];
              next[idx] = { ...item, text: e.target.value };
              update(next);
            }}
            style={{
              flex: 1,
              background: '#0e1118',
              color: '#e6e8ee',
              border: '1px solid #2a2f3a',
              borderRadius: 4,
              padding: '4px 8px',
              textDecoration: item.done ? 'line-through' : 'none',
              opacity: item.done ? 0.6 : 1,
            }}
          />
          <button
            onClick={() => update(content.items.filter((_, i) => i !== idx))}
            style={{ padding: '2px 6px', fontSize: 11 }}
            aria-label="項目を削除"
          >
            ×
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          update([...content.items, { id: ulid(), text: '', done: false }])
        }
        style={{ marginTop: 4, fontSize: 12 }}
      >
        + 項目を追加
      </button>
    </div>
  );
}

function TableEditor({
  content,
  onChange,
}: {
  content: TableContent;
  onChange: (n: NodeContent) => void;
}) {
  const update = (next: Partial<TableContent>) =>
    onChange({ kind: 'table', headers: content.headers, rows: content.rows, ...next });

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr>
            {content.headers.map((h, ci) => (
              <th key={ci} style={{ padding: 4, borderBottom: '1px solid #2a2f3a' }}>
                <input
                  value={h}
                  onChange={(e) => {
                    const next = [...content.headers];
                    next[ci] = e.target.value;
                    update({ headers: next });
                  }}
                  style={cellStyle}
                />
              </th>
            ))}
            <th style={{ width: 28 }}>
              <button
                onClick={() =>
                  update({
                    headers: [...content.headers, `列${content.headers.length + 1}`],
                    rows: content.rows.map((r) => [...r, '']),
                  })
                }
                style={{ padding: '2px 6px', fontSize: 11 }}
                aria-label="列を追加"
              >
                +
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {content.rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td key={ci} style={{ padding: 2 }}>
                  <input
                    value={cell}
                    onChange={(e) => {
                      const next = content.rows.map((r) => [...r]);
                      next[ri][ci] = e.target.value;
                      update({ rows: next });
                    }}
                    style={cellStyle}
                  />
                </td>
              ))}
              <td>
                <button
                  onClick={() => update({ rows: content.rows.filter((_, i) => i !== ri) })}
                  style={{ padding: '2px 6px', fontSize: 11 }}
                  aria-label="行を削除"
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        onClick={() =>
          update({ rows: [...content.rows, content.headers.map(() => '')] })
        }
        style={{ marginTop: 6, fontSize: 12 }}
      >
        + 行を追加
      </button>
    </div>
  );
}

const cellStyle: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  color: '#e6e8ee',
  border: '1px solid transparent',
  borderRadius: 3,
  padding: '3px 6px',
  fontSize: 12,
  outline: 'none',
};
