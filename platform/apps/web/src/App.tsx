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

/* institution-os: live adapter when VITE_API_URL is set, demo adapter otherwise (src/data-access/select.ts). */
const api = createConfiguredApi();
const App = () => (
  <CustomizerProvider>
    <ThemeRoot>
      <ApiProvider api={api}>
        <RouterProvider router={router} />
      </ApiProvider>
    </ThemeRoot>
  </CustomizerProvider>
);

export default App;
