import React, { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  InputAdornment,
  IconButton,
  Alert,
  AlertTitle,
  LinearProgress,
  Stack,
} from '@mui/material';
import LockClockIcon from '@mui/icons-material/LockClock';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useNavigate, useLocation } from 'react-router-dom';

import { AuthLayout } from '../../components/layout/AuthLayout';
import { FormTextField } from '../../components/form/FormTextField';
import { loginSchema, type LoginFormValues } from '../../schemas/auth';
import { useLoginMutation } from '../../store/api/authApi';
import { useAppDispatch } from '../../store/hooks';
import { setCredentials } from '../../store/slice/authSlice';
import { useAuth } from '../../hooks/useAuth';
import { useNotify } from '../../hooks/useNotify';
import { ROUTES } from '../../constants/routes';
import { MESSAGES } from '../../constants/messages';
import {
  clearLoginFreeze,
  formatCountdown,
  loadLoginFreeze,
  parseLoginError,
  saveLoginFreeze,
} from '../../utils/loginFreeze';

// Read cached branding from localStorage — no API call needed on the login page
const getCachedBranding = () => {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('company_branding');
      if (raw) {
        return JSON.parse(raw) as { business_name?: string; logo?: string };
      }
    } catch {
      // ignore storage error
    }
  }
  return undefined;
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const { notifySuccess } = useNotify();

  // Use only the cached branding on login page — avoids an unauthenticated API call.
  // The company API is fetched after login once the user is inside the app.
  const cached = getCachedBranding();
  const businessName = cached?.business_name || 'Anifa Traders';

  const [login, { isLoading }] = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);

  const [initialFreeze] = useState(() => loadLoginFreeze());
  const [freezeUntilMs, setFreezeUntilMs] = useState<number | null>(
    () => initialFreeze?.freezeUntilMs ?? null
  );
  const [remainingFreezeSeconds, setRemainingFreezeSeconds] = useState<number>(() =>
    initialFreeze
      ? Math.max(0, Math.ceil((initialFreeze.freezeUntilMs - Date.now()) / 1000))
      : 0
  );
  const [generalError, setGeneralError] = useState<string | null>(
    () => initialFreeze?.message ?? null
  );
  const [attemptStatus, setAttemptStatus] = useState<{
    remaining: number;
    max: number;
  } | null>(() =>
    initialFreeze && initialFreeze.maxAttempts
      ? { remaining: 0, max: initialFreeze.maxAttempts }
      : null
  );

  const methods = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const targetPath =
    (location.state as { from?: { pathname: string } } | undefined)?.from?.pathname ??
    ROUTES.dashboard;

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(targetPath, { replace: true });
    }
  }, [isAuthenticated, navigate, targetPath]);

  // Live timestamp-backed freeze countdown timer
  useEffect(() => {
    if (freezeUntilMs === null) return;

    const updateRemaining = () => {
      const next = Math.max(0, Math.ceil((freezeUntilMs - Date.now()) / 1000));
      setRemainingFreezeSeconds(next);

      if (next <= 0) {
        setFreezeUntilMs(null);
        setGeneralError(null);
        setAttemptStatus(null);
        clearLoginFreeze();
      }
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [freezeUntilMs]);

  const isFrozen = remainingFreezeSeconds > 0;

  const onSubmit = async (values: LoginFormValues) => {
    if (isFrozen) return;
    setGeneralError(null);

    try {
      const user = await login(values).unwrap();
      clearLoginFreeze();
      setFreezeUntilMs(null);
      setRemainingFreezeSeconds(0);
      setAttemptStatus(null);
      dispatch(setCredentials(user));
      notifySuccess(MESSAGES.auth.loginSuccess);
      navigate(targetPath, { replace: true });
    } catch (err: unknown) {
      const parsed = parseLoginError(err);
      setGeneralError(parsed.message);

      if (parsed.remainingAttempts !== null && parsed.maxAttempts !== null) {
        setAttemptStatus({
          remaining: parsed.remainingAttempts,
          max: parsed.maxAttempts,
        });
      } else if (parsed.isFrozen) {
        setAttemptStatus((prev) => (prev ? { ...prev, remaining: 0 } : null));
      } else {
        setAttemptStatus(null);
      }

      if (parsed.isFrozen && parsed.freezeSeconds > 0) {
        const persisted = saveLoginFreeze(
          parsed.freezeSeconds,
          parsed.message,
          parsed.maxAttempts
        );
        if (persisted) {
          setFreezeUntilMs(persisted.freezeUntilMs);
          setRemainingFreezeSeconds(parsed.freezeSeconds);
        }
      }
    }
  };

  const isSubmitDisabled = isLoading || isFrozen;
  const formattedCountdown = formatCountdown(remainingFreezeSeconds);
  const attemptsPercent =
    attemptStatus && attemptStatus.max > 0
      ? Math.max(0, Math.min(100, (attemptStatus.remaining / attemptStatus.max) * 100))
      : 0;

  return (
    <AuthLayout>
      {/* Business Brand Header */}
      <Box sx={{ mb: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography
          component="h1"
          variant="h4"
          align="center"
          sx={{
            fontWeight: 800,
            fontSize: { xs: '1.75rem', sm: '2.125rem' },
            letterSpacing: '-0.5px',
            color: 'text.primary',
            lineHeight: 1.2,
          }}
        >
          {businessName}
        </Typography>
        <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 0.75 }}>
          Billing &amp; Inventory Management
        </Typography>
      </Box>

      {isFrozen ? (
        <Alert
          severity="error"
          icon={<LockClockIcon />}
          sx={{ width: '100%', mb: 2.5 }}
          data-testid="login-freeze-alert"
        >
          <AlertTitle sx={{ fontWeight: 700 }}>Login Temporarily Frozen</AlertTitle>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {generalError || MESSAGES.auth.throttled}
          </Typography>
          <Typography
            variant="caption"
            fontWeight={700}
            data-testid="login-freeze-countdown"
            sx={{ display: 'block' }}
          >
            Try again in {formattedCountdown}
          </Typography>
        </Alert>
      ) : (
        generalError && (
          <Alert
            severity={attemptStatus && attemptStatus.remaining <= 1 ? 'warning' : 'error'}
            sx={{ width: '100%', mb: 2.5 }}
            data-testid="login-error-alert"
          >
            <Typography variant="body2">{generalError}</Typography>
            {attemptStatus && (
              <Box sx={{ mt: 1.25 }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    data-testid="login-attempts-indicator"
                  >
                    {attemptStatus.remaining} of {attemptStatus.max}{' '}
                    {attemptStatus.remaining === 1 ? 'attempt' : 'attempts'} remaining
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={attemptsPercent}
                  color={attemptStatus.remaining <= 1 ? 'warning' : 'error'}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            )}
          </Alert>
        )
      )}

      <FormProvider {...methods}>
        <Box
          component="form"
          onSubmit={methods.handleSubmit(onSubmit)}
          noValidate
          sx={{ width: '100%' }}
        >
          <FormTextField
            name="username"
            label="Username"
            autoComplete="username"
            autoFocus={!isFrozen}
            disabled={isSubmitDisabled}
            sx={{ mb: 2 }}
          />

          <FormTextField
            name="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            disabled={isSubmitDisabled}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    disabled={isSubmitDisabled}
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{ mb: 3 }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="primary"
            disabled={isSubmitDisabled}
            startIcon={
              isFrozen ? (
                <LockClockIcon />
              ) : isLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
            sx={{ py: 1.2 }}
          >
            {isFrozen
              ? `Frozen (${formattedCountdown})`
              : isLoading
                ? 'Signing In...'
                : 'Sign In'}
          </Button>
        </Box>
      </FormProvider>
    </AuthLayout>
  );
};

export default LoginPage;
