import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';
import './index.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Wrapper seguro para GoogleOAuthProvider
function AppWithProviders() {
  // Usa um client ID fake se não estiver configurado para não quebrar os Hooks
  const clientId = GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID !== 'SEU_CLIENT_ID.apps.googleusercontent.com' 
    ? GOOGLE_CLIENT_ID 
    : 'dummy-client-id-para-evitar-crash.apps.googleusercontent.com';

  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === 'SEU_CLIENT_ID.apps.googleusercontent.com') {
    console.warn('⚠️ Google Client ID não configurado no .env. Ações de login estarão desabilitadas.');
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <App />
    </GoogleOAuthProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <AppWithProviders />
  </ErrorBoundary>
);
