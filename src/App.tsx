import React, { useEffect, useCallback } from 'react';
import { Provider } from 'react-redux';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { RouterProvider } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from './store/hooks';
import { SnackbarHost } from './components/feedback/SnackbarHost';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { FrontendErrorScreen } from './components/feedback/FrontendErrorScreen';
import { BackendErrorScreen } from './components/feedback/BackendErrorScreen';
import { AuthBootstrap } from './components/auth/AuthBootstrap';
import { getTheme, type ThemeMode } from './theme';
import {
  clearBackendError,
  clearFrontendError,
  selectBackendError,
  selectFrontendError,
  selectThemeMode,
  setBackendError,
  setFrontendError,
} from './store/slice/uiSlice';
import { selectAuthStatus } from './store/slice/authSlice';
import { baseApi } from './store/api/baseApi';
import { router } from './routes/AppRouter';
import { store } from './store';
import { ROUTES } from './constants/routes';
import { MESSAGES } from './constants/messages';
import { isBackendBoundaryError, parseApiError } from './utils/apiError';

function hasInAppHistory(): boolean {
  if (typeof window === 'undefined') return false;
  const state = window.history.state as { idx?: number } | null;
  return Boolean(state && typeof state.idx === 'number' && state.idx > 0);
}

const GlobalErrorListener: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const handleWindowError = (event: ErrorEvent) => {
      if (event.message?.includes('ResizeObserver')) {
        return;
      }
      const err = event.error;
      const message =
        err instanceof Error
          ? err.message
          : event.message || MESSAGES.general.unexpectedError;
      const name = err instanceof Error ? err.name : 'RuntimeError';
      dispatch(setFrontendError({ message, name }));
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (isBackendBoundaryError(reason)) {
        const parsed = parseApiError(reason);
        dispatch(
          setBackendError({
            code: parsed.code,
            message: parsed.detail,
            status: parsed.status,
          })
        );
        return;
      }

      if (reason instanceof Error) {
        dispatch(setFrontendError({ message: reason.message, name: reason.name }));
      } else if (typeof reason === 'string' && reason.trim() !== '') {
        dispatch(setFrontendError({ message: reason.trim(), name: 'UnhandledRejection' }));
      }
    };

    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [dispatch]);

  return null;
};

const ThemedApp: React.FC = () => {
  const dispatch = useAppDispatch();
  const themeMode = useAppSelector(selectThemeMode) as ThemeMode;
  const frontendError = useAppSelector(selectFrontendError);
  const backendError = useAppSelector(selectBackendError);
  const authStatus = useAppSelector(selectAuthStatus);
  const theme = getTheme(themeMode);

  const navigateBackSafely = useCallback(
    async (clearAction: () => void, resetCacheIfNoHistory: boolean) => {
      const canGoBack = hasInAppHistory();

      if (canGoBack) {
        await Promise.resolve(router.navigate(-1));
      } else {
        const fallbackRoute =
          authStatus === 'authenticated' ? ROUTES.dashboard : ROUTES.login;
        if (router.state.location.pathname !== fallbackRoute) {
          await Promise.resolve(router.navigate(fallbackRoute, { replace: true }));
        }
        if (resetCacheIfNoHistory) {
          dispatch(baseApi.util.resetApiState());
        }
      }

      clearAction();
    },
    [authStatus, dispatch]
  );

  const handleFrontendBack = useCallback(() => {
    void navigateBackSafely(() => dispatch(clearFrontendError()), false);
  }, [dispatch, navigateBackSafely]);

  const handleBackendBack = useCallback(() => {
    void navigateBackSafely(() => dispatch(clearBackendError()), true);
  }, [dispatch, navigateBackSafely]);

  const renderContent = () => {
    if (frontendError) {
      return (
        <FrontendErrorScreen
          errorMessage={frontendError.message}
          errorName={frontendError.name}
          onBack={handleFrontendBack}
        />
      );
    }

    if (backendError) {
      return (
        <BackendErrorScreen
          message={backendError.message}
          code={backendError.code}
          status={backendError.status}
          onBack={handleBackendBack}
        />
      );
    }

    return (
      <ErrorBoundary onBack={handleFrontendBack}>
        <AuthBootstrap>
          <RouterProvider router={router} />
          <SnackbarHost />
        </AuthBootstrap>
      </ErrorBoundary>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <GlobalErrorListener />
        {renderContent()}
      </LocalizationProvider>
    </ThemeProvider>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <ThemedApp />
      </Provider>
    </ErrorBoundary>
  );
};

export default App;
