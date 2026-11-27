/**
 * pages.test.tsx — real pages rendered in the real Spike theme.
 * ----------------------------------------------------------------------------
 *   • People: typing in the search box filters the TanStack table.
 *   • People: Latin date tokens are bidi-isolated (<bdi dir="ltr">) so RTL
 *     layouts show "20 Nov 2026", not the reordered "Nov 2026 20".
 *   • Audit Ledger: "Verify chain" reports an intact chain, and reports the
 *     exact broken event when the adapter serves a tampered ledger.
 */
import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithShell } from './render';
import { createMockApi } from '@/data-access/api';
import PeoplePage from '@/modules/ios-people/pages/PeoplePage';
import AuditLedgerPage from '@/modules/ios-audit/pages/AuditLedgerPage';

describe('PeoplePage', () => {
  it('filters the directory as you type', async () => {
    renderWithShell(<PeoplePage />, { route: '/people' });
    expect(await screen.findByText('Directory')).toBeInTheDocument();
    expect(screen.getByTestId('row-count')).toHaveTextContent('26 Rows');
    await userEvent.type(screen.getByRole('textbox', { name: 'Search people' }), 'khan');
    await waitFor(() => expect(screen.getByTestId('row-count')).toHaveTextContent('3 Rows'));
    expect(screen.getByText('Zara Khan')).toBeInTheDocument();
    expect(screen.queryByText('Asha Rao')).not.toBeInTheDocument();
  });

  it('isolates date tokens for RTL reading order', async () => {
    const { container } = renderWithShell(<PeoplePage />, { route: '/people' });
    expect(await screen.findByText('Directory')).toBeInTheDocument();
    const isolated = container.querySelectorAll('bdi[dir="ltr"]');
    expect(isolated.length).toBeGreaterThan(0);
    expect(isolated[0]?.textContent).toMatch(/^\d{2} [A-Z][a-z]{2} \d{4}$/);
  });
});

describe('AuditLedgerPage', () => {
  it('verifies an intact chain', async () => {
    renderWithShell(<AuditLedgerPage />, { route: '/audit' });
    await userEvent.click(await screen.findByRole('button', { name: /verify chain/i }));
    expect(await screen.findByText(/Chain intact: all 14 events/)).toBeInTheDocument();
  });

  it('names the first broken event of a tampered ledger', async () => {
    const events = [...(await createMockApi().auditEvents())].sort((a, b) => a.seq - b.seq);
    const tampered = events.map((e) => (e.seq === 10 ? { ...e, purpose: 'curiosity' } : e));
    renderWithShell(<AuditLedgerPage />, { route: '/audit', api: createMockApi({ ledger: tampered }) });
    await userEvent.click(await screen.findByRole('button', { name: /verify chain/i }));
    expect(await screen.findByText(/Chain broken at event #10/)).toBeInTheDocument();
  });
});
