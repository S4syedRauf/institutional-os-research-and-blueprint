/**
 * DataTable — a working TanStack table inside a Spike Admin table card.
 * ----------------------------------------------------------------------------
 * Spike source: src/modules/react-tables/components/TableVisuals.tsx
 *   • TableCard / CardHeader — Card overflow hidden, 54px title row, px 1.5,
 *     1rem/600 title, action icons on the end side.
 *   • ROW_HEIGHT 56 / cell px 1.5 / py 1.1, `hover` rows, last row no border.
 *   • Toolbar strip — the "action strip" of the Dense/Empty tables
 *     (px 2.5, py 1.5, bottom divider).
 *   • Footer — "N Rows" on the start side; "Page x of y", page-size select and
 *     first/prev/next/last icon buttons on the end side.
 * Unlike the Spike demo (static rows) this one is functional: sorting
 * (getSortedRowModel), global filtering (getFilteredRowModel) and pagination
 * (getPaginationRowModel). RTL: chevrons swap so "previous" points to the
 * start side (theme.direction).
 * Customise: ROW_HEIGHT, PAGE_SIZES; columns are passed by each page.
 */
import { useState, type ReactNode } from 'react';
import {
  Box, Card, FormControl, IconButton, MenuItem, Select, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TableSortLabel, Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel,
  useReactTable, type ColumnDef, type FilterFnOption, type SortingState,
} from '@tanstack/react-table';
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronsLeft, IconChevronsRight } from '@/icons';

const ROW_HEIGHT = 56; // [Spike TableVisuals] regular table rows.
const HEADER_HEIGHT = 54; // [Spike TableVisuals] card title row.
const PAGE_SIZES = [10, 20, 50];

export interface DataTableProps<T> {
  title: string;
  /** Muted line under the title (optional). */
  subtitle?: ReactNode;
  /** Buttons/icons on the end side of the 54px header. */
  actions?: ReactNode;
  /** Search box / filters strip under the header. */
  toolbar?: ReactNode;
  data: T[];
  // TanStack column value types differ per column; `any` is the documented idiom (rule relaxed for this file in eslint.config.js, with the reason).
  columns: ColumnDef<T, any>[];
  /** Free-text filter applied across all filterable columns. */
  globalFilter?: string;
  globalFilterFn?: FilterFnOption<T>;
  initialSorting?: SortingState;
  pageSize?: number;
  minWidth?: number;
  /** Rendered in place of the body when there are no rows after filtering. */
  empty?: ReactNode;
  getRowId?: (row: T) => string;
}

export function DataTable<T>({
  title, subtitle, actions, toolbar, data, columns, globalFilter, globalFilterFn = 'includesString',
  initialSorting = [], pageSize = 10, minWidth = 760, empty, getRowId,
}: DataTableProps<T>) {
  const theme = useTheme();
  const rtl = theme.direction === 'rtl';
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    globalFilterFn,
    autoResetPageIndex: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const rows = table.getRowModel().rows;
  const total = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());
  const Prev = rtl ? IconChevronRight : IconChevronLeft;
  const Next = rtl ? IconChevronLeft : IconChevronRight;
  const First = rtl ? IconChevronsRight : IconChevronsLeft;
  const Last = rtl ? IconChevronsLeft : IconChevronsRight;

  return (
    <Card sx={{ overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ minHeight: HEADER_HEIGHT, px: 1.5, py: subtitle ? 1 : 0 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: '1rem', fontWeight: 600 }}>{title}</Typography>
          {subtitle && <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>{subtitle}</Typography>}
        </Box>
        {actions && <Stack direction="row" alignItems="center" spacing={1}>{actions}</Stack>}
      </Stack>
      {toolbar && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ px: 2.5, py: 1.5, borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
          {toolbar}
        </Stack>
      )}
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={{ width: '100%', minWidth, '& .MuiTableCell-root': { height: ROW_HEIGHT, py: 1.1, px: 1.5 } }}>
          <TableHead>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const label = header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <TableCell key={header.id} sx={{ width: header.column.columnDef.meta?.width, whiteSpace: 'nowrap' }} sortDirection={sorted || false}>
                      {header.column.getCanSort() ? (
                        <TableSortLabel active={Boolean(sorted)} direction={sorted || 'asc'} onClick={header.column.getToggleSortingHandler()}>
                          {label}
                        </TableSortLabel>
                      ) : label}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ height: 'auto !important', borderBottom: 0 }}>{empty ?? <Typography color="text.secondary" align="center" sx={{ py: 4 }}>No rows match.</Typography>}</TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow hover key={row.id} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }} data-testid="row-count">{total} {total === 1 ? 'Row' : 'Rows'}</Typography>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography color="text.secondary" sx={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Page {table.getState().pagination.pageIndex + 1} of {pageCount}</Typography>
          <FormControl size="small" sx={{ minWidth: 64 }}>
            <Select value={table.getState().pagination.pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))} IconComponent={IconChevronDown} inputProps={{ 'aria-label': 'Rows per page' }}>
              {PAGE_SIZES.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
            </Select>
          </FormControl>
          <IconButton size="small" aria-label="First page" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()}><First size={17} /></IconButton>
          <IconButton size="small" aria-label="Previous page" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}><Prev size={17} /></IconButton>
          <IconButton size="small" aria-label="Next page" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}><Next size={17} /></IconButton>
          <IconButton size="small" aria-label="Last page" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()}><Last size={17} /></IconButton>
        </Stack>
      </Stack>
    </Card>
  );
}

/* Column meta used above (width hint per column). */
declare module '@tanstack/react-table' {
  interface ColumnMeta<TData, TValue> {
    width?: string | number;
    /** Phantom members: TanStack declares ColumnMeta<TData, TValue>; merged declarations must repeat both parameters. */
    readonly __row?: TData;
    readonly __value?: TValue;
  }
}

export default DataTable;
