import { Component, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
  label?: string;
};

type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', this.props.label ?? '', error);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            style={{
              maxWidth: 480,
              padding: 18,
              background: 'rgba(40,20,24,0.92)',
              border: '1px solid #7a3540',
              borderRadius: 10,
              color: '#ffcfd4',
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6 }}>
              {this.props.label ?? 'コンポーネント'}でエラーが発生しました
            </div>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 10 }}>
              {this.state.error.message}
            </div>
            <button onClick={this.reset}>再試行</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
