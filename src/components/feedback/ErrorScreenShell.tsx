import React, { type ReactNode } from 'react';
import { Box, Button, Chip, Paper, Stack, Typography, alpha, useTheme } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

export interface ErrorScreenShellProps {
  badgeLabel: string;
  title: string;
  subtitle: string;
  message: string;
  errorCode?: string;
  statusLabel?: string;
  accentColor: 'error' | 'warning';
  illustration: ReactNode;
  onBack: () => void;
  backLabel?: string;
  minHeight?: string;
}

export const ErrorScreenShell: React.FC<ErrorScreenShellProps> = ({
  badgeLabel,
  title,
  subtitle,
  message,
  errorCode,
  statusLabel,
  accentColor,
  illustration,
  onBack,
  backLabel = 'Go Back',
  minHeight = '100vh',
}) => {
  const theme = useTheme();
  const paletteColor = theme.palette[accentColor];

  return (
    <Box
      role="alert"
      sx={{
        minHeight,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'background.default',
        p: { xs: 2, sm: 3 },
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 540,
          p: { xs: 3, sm: 5 },
          borderRadius: 3,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          borderColor: alpha(paletteColor.main, 0.25),
          boxShadow:
            theme.palette.mode === 'dark'
              ? `0 12px 40px rgba(0, 0, 0, 0.45), 0 0 0 1px ${alpha(paletteColor.main, 0.15)}`
              : `0 12px 36px rgba(15, 23, 42, 0.08), 0 0 0 1px ${alpha(paletteColor.main, 0.1)}`,
        }}
      >
        {/* Expressive Visual Illustration Emblem */}
        <Box
          sx={{
            position: 'relative',
            width: 108,
            height: 108,
            borderRadius: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 2.5,
            background: `radial-gradient(circle at 30% 30%, ${alpha(paletteColor.light, 0.26)}, ${alpha(paletteColor.main, 0.1)})`,
            border: '1.5px solid',
            borderColor: alpha(paletteColor.main, 0.28),
            boxShadow: `0 8px 24px ${alpha(paletteColor.main, 0.16)}`,
          }}
        >
          {illustration}
        </Box>

        {/* Boundary Type Pill */}
        <Chip
          label={badgeLabel}
          color={accentColor}
          size="small"
          variant="outlined"
          sx={{
            mb: 1.5,
            fontWeight: 700,
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            fontSize: '0.7rem',
            backgroundColor: alpha(paletteColor.main, 0.08),
          }}
        />

        {/* Headline & Explanation */}
        <Typography
          variant="h5"
          component="h1"
          fontWeight={700}
          sx={{
            fontSize: { xs: '1.35rem', sm: '1.6rem' },
            mb: 1,
            color: 'text.primary',
          }}
        >
          {title}
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 3, maxWidth: 440, lineHeight: 1.6 }}
        >
          {subtitle}
        </Typography>

        {/* Specific Error Message Box */}
        <Box
          sx={{
            width: '100%',
            p: 2,
            mb: 3.5,
            borderRadius: 2,
            textAlign: 'left',
            backgroundColor: alpha(paletteColor.main, theme.palette.mode === 'dark' ? 0.12 : 0.05),
            border: '1px solid',
            borderColor: alpha(paletteColor.main, 0.28),
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={1}
            flexWrap="wrap"
            sx={{ mb: 1 }}
          >
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                color: paletteColor.main,
              }}
            >
              Issue Details
            </Typography>
            <Stack direction="row" spacing={0.75} alignItems="center">
              {statusLabel && (
                <Chip
                  label={statusLabel}
                  size="small"
                  color={accentColor}
                  sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                />
              )}
              {errorCode && (
                <Chip
                  label={errorCode}
                  size="small"
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                />
              )}
            </Stack>
          </Stack>

          <Typography
            variant="body2"
            data-testid="error-screen-message"
            sx={{
              color: 'text.primary',
              fontWeight: 500,
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.55,
            }}
          >
            {message}
          </Typography>
        </Box>

        {/* Back Button */}
        <Button
          variant="contained"
          color="primary"
          size="large"
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          sx={{
            width: { xs: '100%', sm: 'auto' },
            minWidth: { sm: 180 },
            px: 3.5,
            py: 1.1,
            fontWeight: 600,
          }}
        >
          {backLabel}
        </Button>
      </Paper>
    </Box>
  );
};
