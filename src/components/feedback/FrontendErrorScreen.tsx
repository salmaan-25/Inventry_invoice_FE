import React from 'react';
import { Box, useTheme } from '@mui/material';
import BugReportRoundedIcon from '@mui/icons-material/BugReportRounded';
import { ErrorScreenShell } from './ErrorScreenShell';
import { MESSAGES } from '../../constants/messages';

export interface FrontendErrorScreenProps {
  errorMessage?: string;
  errorName?: string;
  title?: string;
  subtitle?: string;
  onBack: () => void;
  backLabel?: string;
  minHeight?: string;
}

const FrontendErrorIllustration: React.FC = () => {
  const theme = useTheme();
  const accent = theme.palette.warning.main;

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Stylized Browser / App Window SVG */}
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="6"
          y="10"
          width="52"
          height="42"
          rx="8"
          stroke={accent}
          strokeWidth="3"
          fill={theme.palette.background.paper}
        />
        <line x1="6" y1="22" x2="58" y2="22" stroke={accent} strokeWidth="2.5" />
        <circle cx="14" cy="16" r="2" fill={accent} />
        <circle cx="21" cy="16" r="2" fill={accent} />
        <circle cx="28" cy="16" r="2" fill={accent} />
        {/* Code / UI Fault Indicator */}
        <path
          d="M24 32L18 38L24 44"
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M40 32L46 38L40 44"
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M34 30L30 46"
          stroke={accent}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Corner Bug Badge */}
      <Box
        sx={{
          position: 'absolute',
          bottom: -6,
          right: -6,
          width: 30,
          height: 30,
          borderRadius: '50%',
          backgroundColor: 'warning.main',
          color: 'warning.contrastText',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 2,
          border: '2px solid',
          borderColor: 'background.paper',
        }}
      >
        <BugReportRoundedIcon sx={{ fontSize: 18 }} />
      </Box>
    </Box>
  );
};

export const FrontendErrorScreen: React.FC<FrontendErrorScreenProps> = ({
  errorMessage,
  errorName,
  title = 'Frontend Application Error',
  subtitle = 'A client-side rendering or script issue interrupted this screen. You can return to the previous page safely.',
  onBack,
  backLabel = 'Go Back',
  minHeight,
}) => {
  const displayMessage = errorMessage?.trim() || MESSAGES.general.unexpectedError;

  return (
    <ErrorScreenShell
      badgeLabel="Frontend Error"
      title={title}
      subtitle={subtitle}
      message={displayMessage}
      errorCode={errorName && errorName !== 'Error' ? errorName : 'UI_EXCEPTION'}
      accentColor="warning"
      illustration={<FrontendErrorIllustration />}
      onBack={onBack}
      backLabel={backLabel}
      minHeight={minHeight}
    />
  );
};
