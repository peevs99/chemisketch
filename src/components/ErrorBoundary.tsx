// src/components/ErrorBoundary.tsx
import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('ChemiSketch Error:', error, info);
        // Send to error tracking service in production
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback || (
                <div style={{ padding: 20, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif' }}>
                    <h2 style={{ color: '#dc2626' }}>Something went wrong</h2>
                    <p style={{ color: '#4b5563' }}>{this.state.error?.message}</p>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        style={{
                            marginTop: 16,
                            padding: '8px 16px',
                            backgroundColor: '#2563eb',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer'
                        }}
                    >
                        Try Again
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
