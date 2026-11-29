import React, { type ReactNode } from 'react';
import { Box, Paper, Container, Typography, Switch } from '@mui/material';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { toggleThemeMode, selectThemeMode } from '../../store/slice/uiSlice';

export interface AuthLayoutProps {
  children: ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  const dispatch = useAppDispatch();
  const themeMode = useAppSelector(selectThemeMode);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'background.default',
        py: 4,
        position: 'relative',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 16, sm: 24 },
          right: { xs: 16, sm: 24 },
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          px: 1.25,
          py: 0.5,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          boxShadow: 1,
          zIndex: 10,
        }}
      >
        {themeMode === 'dark' ? (
          <DarkModeIcon fontSize="small" sx={{ color: 'primary.light' }} />
        ) : (
          <LightModeIcon fontSize="small" sx={{ color: 'warning.main' }} />
        )}
        <Typography
          variant="caption"
          sx={{
            fontWeight: 600,
            color: 'text.secondary',
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            userSelect: 'none',
          }}
        >
          {themeMode === 'dark' ? 'Dark' : 'Light'}
        </Typography>
        <Switch
          size="small"
          checked={themeMode === 'dark'}
          onChange={() => dispatch(toggleThemeMode())}
          inputProps={{ 'aria-label': 'toggle dark or light mode' }}
        />
      </Box>

      <Container maxWidth="xs">
        <Paper
          sx={{
            p: { xs: 3, sm: 4 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            boxShadow: 2,
            borderRadius: 2,
          }}
        >
          {children}
        </Paper>
      </Container>
    </Box>
  );
};
