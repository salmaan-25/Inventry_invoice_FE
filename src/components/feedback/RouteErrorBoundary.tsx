import React from 'react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';
import { FrontendErrorScreen } from './FrontendErrorScreen';
import { ROUTES } from '../../constants/routes';
import { MESSAGES } from '../../constants/messages';

function extractRouteErrorInfo(error: unknown): { message: string; name?: string } {
  if (isRouteErrorResponse(error)) {
    const dataMsg =
      error.data && typeof error.data === 'object' && 'message' in error.data && typeof error.data.message === 'string'
        ? error.data.message.trim()
        : typeof error.data === 'string'
          ? error.data.trim()
          : '';

    return {
      message: dataMsg || error.statusText || MESSAGES.general.unexpectedError,
      name: `ROUTE_${error.status}`,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message.trim() || MESSAGES.general.unexpectedError,
      name: error.name,
    };
  }

  if (typeof error === 'string' && error.trim() !== '') {
    return { message: error.trim() };
  }

  return { message: MESSAGES.general.unexpectedError };
}

export const RouteErrorBoundary: React.FC = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  const { message, name } = extractRouteErrorInfo(error);

  const handleBack = () => {
    const historyState = typeof window !== 'undefined' ? (window.history.state as { idx?: number } | null) : null;
    if (historyState && typeof historyState.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
    } else {
      navigate(ROUTES.dashboard, { replace: true });
    }
  };

  return (
    <FrontendErrorScreen
      errorMessage={message}
      errorName={name}
      onBack={handleBack}
    />
  );
};
