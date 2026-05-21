---
description: 新しいノードタイプ（例: 'reference', 'idea'）をスキーマ・型・UIに追加する一連の変更を行う
argument-hint: <type-name> <description>
---

`$ARGUMENTS` で指定された新しいノードタイプをアプリ全体に追加してください。

## 手順

1. **スキーマ更新**: `src-tauri/migrations/` に新しいマイグレーションファイルを追加し、`nodes.type` の CHECK 制約を更新
2. **TS 型更新**: `src/types/node.ts` の `Node['type']` ユニオン型に追加
3. **Rust 型更新**: `src-tauri/src/` の対応する enum に追加
4. **UI**: ノード作成メニュー（`src/components/`）にエントリ追加、アイコンを選定
5. **グラフ表示**: ノード色・サイズのマッピング（`src/components/graph/`）に新タイプを追加

各ステップで対応するサブエージェント（[db-schema](.claude/agents/db-schema.md), [ui-component](.claude/agents/ui-component.md), [graph-viz](.claude/agents/graph-viz.md)）に委譲して構いません。

完了後、`pnpm tauri dev` で起動して新しいタイプのノードが作成・表示できることを確認してください。
