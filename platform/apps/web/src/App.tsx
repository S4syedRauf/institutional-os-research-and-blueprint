/**
 * App — provider stack. Keep this file tiny; everything configurable lives in
 * src/config/theme.config.ts (defaults) and the customizer (live).
 */
import { RouterProvider } from 'react-router';
import { CustomizerProvider } from '@/context/CustomizerContext';
import { ThemeRoot } from '@/theme/ThemeRoot';
import { router } from '@/routes/Router';
import { ApiProvider, createMockApi } from '@/data-access/api';

/* institution-os: swap createMockApi() for the HTTP adapter when apps/api ships. */
const api = createMockApi();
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
