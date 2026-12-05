import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ThemeProvider } from '@mui/material';
import { getTheme } from '../../../theme';
import { FrontendErrorScreen } from '../FrontendErrorScreen';
import { BackendErrorScreen } from '../BackendErrorScreen';
import { ErrorBoundary } from '../ErrorBoundary';
import { API_ERROR_CODE } from '../../../constants/apiErrorCodes';

afterEach(() => {
  cleanup();
});

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={getTheme('light')}>{ui}</ThemeProvider>);

describe('FrontendErrorScreen', () => {
  it('renders frontend error details and invokes onBack when clicking Go Back', () => {
    const onBack = vi.fn();

    renderWithTheme(
      <FrontendErrorScreen
        errorMessage="Cannot read properties of undefined (reading 'invoice_number')"
        errorName="TypeError"
        onBack={onBack}
      />
    );

    expect(screen.getByText('Frontend Error')).toBeTruthy();
    expect(screen.getByText('Frontend Application Error')).toBeTruthy();
    expect(screen.getByText('TypeError')).toBeTruthy();
    expect(screen.getByTestId('error-screen-message').textContent).toBe(
      "Cannot read properties of undefined (reading 'invoice_number')"
    );

    fireEvent.click(screen.getByRole('button', { name: /go back/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('BackendErrorScreen', () => {
  it('renders HTTP 500 backend error details and invokes onBack when clicking Go Back', () => {
    const onBack = vi.fn();

    renderWithTheme(
      <BackendErrorScreen
        message="Database connection pool exhausted."
        code="DATABASE_ERROR"
        status={500}
        onBack={onBack}
      />
    );

    expect(screen.getByText('Backend Issue')).toBeTruthy();
    expect(screen.getByText('Backend Service Error')).toBeTruthy();
    expect(screen.getByText('HTTP 500')).toBeTruthy();
    expect(screen.getByText('DATABASE_ERROR')).toBeTruthy();
    expect(screen.getByTestId('error-screen-message').textContent).toBe(
      'Database connection pool exhausted.'
    );

    fireEvent.click(screen.getByRole('button', { name: /go back/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('adapts title and copy for network unreachable errors', () => {
    const onBack = vi.fn();

    renderWithTheme(
      <BackendErrorScreen
        message="Unable to connect to the server. Please check your internet connection."
        code={API_ERROR_CODE.NETWORK_ERROR}
        onBack={onBack}
      />
    );

    expect(screen.getByText('Unable to Reach Backend Server')).toBeTruthy();
    expect(screen.getByText(API_ERROR_CODE.NETWORK_ERROR)).toBeTruthy();
  });
});

describe('ErrorBoundary', () => {
  it('catches child render exceptions, shows FrontendErrorScreen with message, and resets on Back', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onBack = vi.fn();

    const BrokenComponent: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
      if (shouldThrow) {
        throw new Error('Unexpected UI state crash in invoice widget');
      }
      return <div>Recovered Content</div>;
    };

    const { rerender } = renderWithTheme(
      <ErrorBoundary onBack={onBack}>
        <BrokenComponent shouldThrow />
      </ErrorBoundary>
    );

    expect(screen.getByText('Frontend Application Error')).toBeTruthy();
    expect(screen.getByTestId('error-screen-message').textContent).toBe(
      'Unexpected UI state crash in invoice widget'
    );

    rerender(
      <ThemeProvider theme={getTheme('light')}>
        <ErrorBoundary onBack={onBack}>
          <BrokenComponent shouldThrow={false} />
        </ErrorBoundary>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /go back/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Recovered Content')).toBeTruthy();

    consoleSpy.mockRestore();
  });
});
