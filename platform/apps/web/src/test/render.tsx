/**
 * renderWithShell — mounts a page inside the same providers as src/App.tsx
 * (CustomizerProvider › ThemeRoot › ApiProvider) plus a MemoryRouter, so
 * component tests exercise the real Spike theme and the PlatformApi contract.
 * Customise: pass `api` to inject a tampered ledger or failing adapter.
 */
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { CustomizerProvider } from '@/context/CustomizerContext';
import { ThemeRoot } from '@/theme/ThemeRoot';
import { ApiProvider, createMockApi, type PlatformApi } from '@/data-access/api';

export const renderWithShell = (ui: ReactElement, { api = createMockApi(), route = '/' }: { api?: PlatformApi; route?: string } = {}) =>
  render(
    <CustomizerProvider>
      <ThemeRoot>
        <ApiProvider api={api}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </ApiProvider>
      </ThemeRoot>
    </CustomizerProvider>,
  );
