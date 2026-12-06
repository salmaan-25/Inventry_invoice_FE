import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../../../store/api/baseApi';
import authReducer from '../../../store/slice/authSlice';
import uiReducer from '../../../store/slice/uiSlice';
import { getTheme } from '../../../theme';
import { LoginPage } from '../LoginPage';

function createTestStore() {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      auth: authReducer,
      ui: uiReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
}

function renderLogin() {
  const testStore = createTestStore();
  return render(
    <Provider store={testStore}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter initialEntries={['/login']}>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    </Provider>
  );
}

const OriginalRequest = globalThis.Request;

describe('LoginPage failed attempts & freeze flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(globalThis, 'Request').mockImplementation((input, init) => {
      const normalizedInput =
        typeof input === 'string' && input.startsWith('/')
          ? `http://localhost${input}`
          : input;
      if (init && 'signal' in init) {
        const { signal: _signal, ...rest } = init;
        void _signal;
        return new OriginalRequest(normalizedInput, rest);
      }
      return new OriginalRequest(normalizedInput, init);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('displays remaining attempts message and indicator on 400 failed attempts 1-4 without triggering auth/me refetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'VALIDATION_ERROR',
          message:
            'Invalid credentials. Please try again. 4 attempts remaining before login freezes.',
          fields: { non_field_errors: ['Invalid credentials. Please try again.'] },
          details: [],
          remaining_attempts: 4,
          max_attempts: 5,
          freeze_seconds: 0,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('login-error-alert')).toBeTruthy();
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(
        'Invalid credentials. Please try again. 4 attempts remaining before login freezes.'
      )
    ).toBeTruthy();
    expect(screen.getByTestId('login-attempts-indicator').textContent).toBe(
      '4 of 5 attempts remaining'
    );
    expect((screen.getByLabelText(/username/i) as HTMLInputElement).disabled).toBe(false);
  });

  it('freezes the form and displays 05:00 countdown on 5th failed attempt with freeze_seconds=300', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'VALIDATION_ERROR',
          message:
            'Invalid credentials. Please try again. Login is now frozen for 5 minutes due to too many failed attempts.',
          fields: { non_field_errors: ['Invalid credentials. Please try again.'] },
          details: [],
          remaining_attempts: 0,
          max_attempts: 5,
          freeze_seconds: 300,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrong5' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('login-freeze-alert')).toBeTruthy();
    });

    expect(screen.getByText('Login Temporarily Frozen')).toBeTruthy();
    expect(screen.getByTestId('login-freeze-countdown').textContent).toBe('Try again in 05:00');
    expect((screen.getByLabelText(/username/i) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/^password$/i) as HTMLInputElement).disabled).toBe(true);

    const lockedBtn = screen.getByRole('button', { name: /frozen \(05:00\)/i }) as HTMLButtonElement;
    expect(lockedBtn.disabled).toBe(true);
  });

  it('handles 429 THROTTLED with Retry-After header and unlocks once countdown expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'));

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'THROTTLED',
          message: 'Request was throttled. Try again in 3 seconds.',
          fields: {},
          details: [],
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '3',
          },
        }
      )
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrong' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('login-freeze-alert')).toBeTruthy();
    expect(screen.getByTestId('login-freeze-countdown').textContent).toBe('Try again in 00:03');

    await act(async () => {
      vi.advanceTimersByTime(3500);
    });

    expect(screen.queryByTestId('login-freeze-alert')).toBeNull();
    expect((screen.getByRole('button', { name: /sign in/i }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });
});
