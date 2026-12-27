import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card } from '../ui';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  componentDidCatch() {
    // Error captured cleanly by boundary fallback UI
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6 text-ink">
        <Card padding="lg" className="max-w-md space-y-4 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-ink">Something went wrong</h1>
            <p className="text-sm text-ink-secondary">
              {this.state.message || 'An unexpected interface error occurred.'}
            </p>
          </div>
          <Button variant="primary" leftIcon={RotateCcw} onClick={this.handleReload}>
            Return to IntelliLearn AI
          </Button>
        </Card>
      </div>
    );
  }
}
