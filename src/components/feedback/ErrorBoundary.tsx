import { Component, type ErrorInfo, type ReactNode } from 'react';
import { FrontendErrorScreen } from './FrontendErrorScreen';
import { MESSAGES } from '../../constants/messages';

interface Props {
  children: ReactNode;
  onBack?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: undefined,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log to reporting service if available
    if (process.env.NODE_ENV !== 'production') {
      void error;
      void errorInfo;
    }
  }

  private handleBack = () => {
    this.setState({ hasError: false, error: undefined });
    if (this.props.onBack) {
      this.props.onBack();
      return;
    }

    if (typeof window !== 'undefined') {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.assign('/');
      }
    }
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <FrontendErrorScreen
          errorMessage={this.state.error?.message || MESSAGES.general.unexpectedError}
          errorName={this.state.error?.name}
          onBack={this.handleBack}
        />
      );
    }

    return this.props.children;
  }
}
