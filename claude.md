# Graph Knowledge App

Notion風の知識整理 + タスク管理デスクトップアプリ。ローカルファースト・オフライン動作・任意でクラウド同期。

## 目的とユースケース

- 修士論文、研究、インターン、就活などのアイデア整理
- ノートをノード、リンクをエッジとして **グラフUIで関連を可視化**
- ノードをクリックすると関連ノードがアニメーションで展開、無関係なノードはフェードアウト
- 機微な情報を扱うため **ローカル保存が基本**。共有は明示的にエクスポート/同期したものだけ

## 開発フェーズ戦略

ユーザーの環境に Rust が未インストールのため、二段階で進める。

- **Phase 1（現在）**: Vite + React Web版で MVP を作る。ブラウザで動作、IndexedDB に保存。すぐ触れる。
- **Phase 2（後日）**: Rust 環境を整え、同じ `src/` を Tauri で包む。データは SQLite に移行。

Phase 1 で書く React コンポーネント・状態管理・型は **そのまま Phase 2 でも使える**。

## 技術スタック

| 層 | Phase 1 (Web) | Phase 2 (Desktop) |
|---|---|---|
| ランタイム | ブラウザ | **Tauri 2.x** (Rust + WebView) |
| フロント | **React + TypeScript + Vite** | 同左 |
| グラフ可視化 | **react-force-graph-2d** | 同左 |
| アニメーション | **Framer Motion** | 同左 |
| ブロックエディタ | **TipTap** | 同左 |
| 永続化 | **IndexedDB** (`idb-keyval` or `Dexie`) | **SQLite** (`tauri-plugin-sql`) |
| 状態管理 | **Zustand** | 同左 |
| UI | **shadcn/ui + Tailwind CSS** | 同左 |
| 同期(将来) | — | CRDT (**Yjs**) |

> 変更する場合はこの表を更新すること。

## ディレクトリ構造（想定）

```
Graph_Knowledge_app/
├── claude.md                  # このファイル（プロジェクト指針）
├── .claude/
│   ├── settings.json          # 権限・環境変数
│   ├── agents/                # 専門サブエージェント
│   │   ├── graph-viz.md
│   │   ├── db-schema.md
│   │   └── ui-component.md
│   └── commands/              # スラッシュコマンド
│       ├── bootstrap.md       # 初期化用
│       └── new-node-type.md
├── src-tauri/                 # Rust (バックエンド)
│   ├── src/
│   ├── migrations/            # SQLite マイグレーション
│   └── Cargo.toml
├── src/                       # React (フロント)
│   ├── components/
│   │   ├── graph/             # グラフ可視化
│   │   ├── editor/            # ブロックエディタ
│   │   └── ui/                # shadcn/ui
│   ├── stores/                # Zustand store
│   ├── db/                    # SQLite クエリ層
│   ├── types/
│   └── App.tsx
├── package.json
└── vite.config.ts
```

## データモデル（ドラフト）

```typescript
type Node = {
  id: string;                    // ULID
  title: string;
  body: string;                  // TipTap JSON
  type: 'note' | 'task' | 'topic' | 'project';
  tags: string[];
  status?: 'todo' | 'doing' | 'done';   // task のとき
  createdAt: number;
  updatedAt: number;
};

type Edge = {
  id: string;
  source: string;                // Node.id
  target: string;                // Node.id
  kind: 'relates' | 'parent' | 'depends' | 'mentions';
  weight?: number;
};
```

## コーディング規約

- TypeScript の `strict: true` 必須。`any` 禁止（やむを得ない場合は `// FIXME:` コメント付き）
- React コンポーネントは関数コンポーネント + Hooks のみ
- ファイル名は `kebab-case`、コンポーネント名は `PascalCase`
- DB アクセスは必ず `src/db/` 経由（コンポーネントから直接 SQL を書かない）
- グラフのレイアウト計算は **メインスレッドを止めない** こと
- ぬるぬる動かすため **60fps** を目標。大量ノード時は `cooldownTicks` を調整

## 実行方法

**Phase 1 (Web)**
```bash
pnpm install
pnpm dev                # http://localhost:5173 で起動
pnpm build              # 本番ビルド
```

**Phase 2 (Tauri 化後)**
```bash
pnpm tauri dev
pnpm tauri build
```

## 開発の進め方

1. 新機能は **小さく** PR を分ける（1機能 = 1ブランチ）
2. グラフ表示・エディタ・DB のいずれかを触る変更は、まず `src/types/` の型から
3. UI 変更後は `pnpm tauri dev` で実際に起動して動作確認すること

## やらないこと

- Electron への乗り換え（重い）
- サーバー必須化（ローカルファースト維持）
- ユーザーに無断で外部送信
