import { Component } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, RefreshCw, ArrowLeft, Loader2 } from 'lucide-react';

export function RouteLoading() {
  return <main className="release-state" role="status" aria-live="polite" aria-busy="true">
    <div className="release-state-panel"><Loader2 className="release-spinner" size={30} aria-hidden="true" />
      <h1>Loading workspace</h1><p>Preparing your requested page.</p></div>
  </main>;
}

class RecoveryBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(previous) {
    if (this.state.failed && previous.routeKey !== this.props.routeKey) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="release-state"><section className="release-state-panel" role="alert">
      <AlertCircle size={32} aria-hidden="true" /><h1>Unable to display this page</h1>
      <p>Refresh the page to retry. If the problem continues, return to your workspace or contact support. Unsaved changes may be lost on refresh.</p>
      <div className="release-state-actions"><button type="button" onClick={() => window.location.reload()}><RefreshCw size={16} /> Refresh page</button>
      <Link to="/workspaces"><ArrowLeft size={16} /> My workspaces</Link></div>
    </section></main>;
  }
}
export function RouteRecovery({ children }) {
  const { pathname } = useLocation();
  return <RecoveryBoundary routeKey={pathname}>{children}</RecoveryBoundary>;
}
