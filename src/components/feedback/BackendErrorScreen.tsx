import React from 'react';
import { Box, useTheme } from '@mui/material';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import { ErrorScreenShell } from './ErrorScreenShell';
import { API_ERROR_CODE } from '../../constants/apiErrorCodes';
import { MESSAGES } from '../../constants/messages';

export interface BackendErrorScreenProps {
  message?: string;
  code?: string;
  status?: number;
  onBack: () => void;
  backLabel?: string;
  minHeight?: string;
}

const BackendErrorIllustration: React.FC<{ isNetworkIssue: boolean }> = ({ isNetworkIssue }) => {
  const theme = useTheme();
  const accent = theme.palette.error.main;

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {isNetworkIssue ? (
        <CloudOffRoundedIcon sx={{ fontSize: 56, color: 'error.main' }} />
      ) : (
        /* Stylized Server Stack SVG */
        <svg
          width="62"
          height="62"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="10"
            width="44"
            height="18"
            rx="4"
            stroke={accent}
            strokeWidth="3"
            fill={theme.palette.background.paper}
          />
          <circle cx="19" cy="19" r="2.5" fill={accent} />
          <line x1="27" y1="19" x2="45" y2="19" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />

          <rect
            x="10"
            y="34"
            width="44"
            height="18"
            rx="4"
            stroke={accent}
            strokeWidth="3"
            fill={theme.palette.background.paper}
          />
          <circle cx="19" cy="43" r="2.5" fill={accent} />
          <line x1="27" y1="43" x2="45" y2="43" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      )}

      {/* Corner Alert Badge */}
      <Box
        sx={{
          position: 'absolute',
          bottom: -6,
          right: -6,
          width: 30,
          height: 30,
          borderRadius: '50%',
          backgroundColor: 'error.main',
          color: 'error.contrastText',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 2,
          border: '2px solid',
          borderColor: 'background.paper',
        }}
      >
        <ErrorRoundedIcon sx={{ fontSize: 18 }} />
      </Box>
    </Box>
  );
};

export const BackendErrorScreen: React.FC<BackendErrorScreenProps> = ({
  message,
  code,
  status,
  onBack,
  backLabel = 'Go Back',
  minHeight,
}) => {
  const isNetworkIssue =
    code === API_ERROR_CODE.NETWORK_ERROR || code === 'TIMEOUT_ERROR';

  const title = isNetworkIssue
    ? 'Unable to Reach Backend Server'
    : 'Backend Service Error';

  const subtitle = isNetworkIssue
    ? 'The application could not connect to the backend server. Please verify the server is running or check your network connection.'
    : 'The backend server encountered an unexpected error while processing this request.';

  const displayMessage =
    message?.trim() ||
    (isNetworkIssue ? MESSAGES.general.networkError : 'Server error. Please try again later.');

  const statusLabel = status ? `HTTP ${status}` : undefined;

  return (
    <ErrorScreenShell
      badgeLabel="Backend Issue"
      title={title}
      subtitle={subtitle}
      message={displayMessage}
      errorCode={code || API_ERROR_CODE.UNKNOWN_ERROR}
      statusLabel={statusLabel}
      accentColor="error"
      illustration={<BackendErrorIllustration isNetworkIssue={isNetworkIssue} />}
      onBack={onBack}
      backLabel={backLabel}
      minHeight={minHeight}
    />
  );
};
