/**
 * App — provider stack. Keep this file tiny; everything configurable lives in
 * src/config/theme.config.ts (defaults) and the customizer (live).
 */
import { RouterProvider } from 'react-router';
import { CustomizerProvider } from '@/context/CustomizerContext';
import { ThemeRoot } from '@/theme/ThemeRoot';
import { router } from '@/routes/Router';

const App = () => (
  <CustomizerProvider>
    <ThemeRoot>
      <RouterProvider router={router} />
    </ThemeRoot>
  </CustomizerProvider>
);

export default App;
