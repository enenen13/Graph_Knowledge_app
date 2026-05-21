import { ErrorBoundary } from '@/components/error-boundary';
import { KnowledgeGraph } from '@/components/graph/knowledge-graph';
import { Toolbar } from '@/components/toolbar';
import { NodePanel } from '@/components/node-panel';

export function App() {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <ErrorBoundary label="グラフ">
        <KnowledgeGraph />
      </ErrorBoundary>
      <ErrorBoundary label="ツールバー">
        <Toolbar />
      </ErrorBoundary>
      <ErrorBoundary label="ノードパネル">
        <NodePanel />
      </ErrorBoundary>
    </div>
  );
}
