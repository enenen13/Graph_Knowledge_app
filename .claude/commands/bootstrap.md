---
description: プロジェクトを初期化する（Tauri + React + Vite + 依存関係インストール）。空のリポジトリから一度だけ実行。
---

このリポジトリはまだ Tauri プロジェクトとして初期化されていません。以下の手順で初期化してください。

## 手順

1. `pnpm` がインストールされているか確認。なければ `npm install -g pnpm` を提案
2. Tauri 公式テンプレートでプロジェクト作成:
   ```bash
   pnpm create tauri-app@latest . --template react-ts --manager pnpm
   ```
3. 必要なパッケージを追加:
   ```bash
   pnpm add react-force-graph-2d framer-motion zustand @tiptap/react @tiptap/starter-kit ulid
   pnpm add -D tailwindcss postcss autoprefixer @types/node
   pnpm add @tauri-apps/plugin-sql
   ```
4. Tailwind 初期化:
   ```bash
   pnpm exec tailwindcss init -p
   ```
5. `src-tauri/Cargo.toml` に `tauri-plugin-sql` を追加
6. `CLAUDE.md` の「実行方法」セクションを実際のコマンドで更新
7. 初期動作確認: `pnpm tauri dev`

## 注意

- 既存ファイル（`CLAUDE.md`, `.claude/`, `claude.md`）は **絶対に上書きしないこと**
- `git status` で変更を確認しつつ進める
- うまくいかない場合は途中で止めて報告する
