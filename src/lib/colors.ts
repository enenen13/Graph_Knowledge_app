// 階層（depth）ごとのネオングラデーション。
// ノードの色は depth に連動し、階層が変わると色も変わる。
export const DEPTH_COLORS = [
  '#5eead4', // 0: アクアシアン
  '#38bdf8', // 1: スカイブルー
  '#818cf8', // 2: インディゴ
  '#c084fc', // 3: パープル
  '#f472b6', // 4: ピンク
  '#fb923c', // 5: オレンジ
  '#facc15', // 6: イエロー
  '#a3e635', // 7: ライムグリーン
];

export function colorForDepth(d: number): string {
  if (d < 0) return DEPTH_COLORS[0];
  return DEPTH_COLORS[d % DEPTH_COLORS.length];
}
