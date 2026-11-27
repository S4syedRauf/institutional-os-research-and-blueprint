/**
 * App — provider stack. Keep this file tiny; everything configurable lives in
 * src/config/theme.config.ts (defaults) and the customizer (live).
 */
import { RouterProvider } from 'react-router';
import { CustomizerProvider } from '@/context/CustomizerContext';
import { ThemeRoot } from '@/theme/ThemeRoot';
import { router } from '@/routes/Router';
import { ApiProvider } from '@/data-access/api';
import { createConfiguredApi } from '@/data-access/select';
import { readAuthConfig } from '@/auth/config';
import { createUserManager } from '@/auth/manager';
import { AuthProvider, accessTokenFrom } from '@/auth/AuthContext';

/* institution-os (ADR-0010): demo mode without VITE_API_URL; live mode needs the OIDC settings and fails closed otherwise. */
const authConfig = readAuthConfig(import.meta.env as Record<string, string | undefined>, window.location.origin);
const manager = authConfig.mode === 'live' ? createUserManager(authConfig) : undefined;
/* The API asks the in-memory OIDC session for the token on every request (never a storage key). */
const api = createConfiguredApi(manager ? { getToken: () => accessTokenFrom(manager) } : {});

const App = () => (
  <CustomizerProvider>
    <ThemeRoot>
      <AuthProvider config={authConfig} {...(manager ? { manager } : {})}>
        <ApiProvider api={api}>
          <RouterProvider router={router} />
        </ApiProvider>
      </AuthProvider>
    </ThemeRoot>
  </CustomizerProvider>
);

export default App;
