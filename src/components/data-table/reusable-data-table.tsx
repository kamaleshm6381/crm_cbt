"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
  type CellData,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/config/constants";
import { cn } from "@/lib/utils";

export const crmTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
  },
});

export type CrmTableFeatures = typeof crmTableFeatures;

export type ReusableColumnDef<
  TData extends RowData,
  TValue extends CellData = CellData,
> = ColumnDef<CrmTableFeatures, TData, TValue>;

export function createCrmColumnHelper<TData extends RowData>() {
  return createColumnHelper<CrmTableFeatures, TData>();
}

export interface ReusableDataTableProps<TData extends RowData> {
  readonly data: readonly TData[];
  readonly columns: ReadonlyArray<ReusableColumnDef<TData>>;
  readonly getRowId?: (row: TData, index: number) => string;
  readonly searchable?: boolean;
  readonly searchPlaceholder?: string;
  readonly searchValue?: string;
  readonly onSearchChange?: (value: string) => void;
  readonly toolbar?: ReactNode;
  readonly enableSorting?: boolean;
  readonly enablePagination?: boolean;
  readonly initialPageSize?: number;
  readonly pageSizeOptions?: readonly number[];
  readonly enableRowSelection?: boolean;
  readonly showSelectionColumn?: boolean;
  readonly rowSelection?: RowSelectionState;
  readonly onRowSelectionChange?: (selection: RowSelectionState) => void;
  readonly renderRowActions?: (row: TData) => ReactNode;
  readonly actionsHeaderLabel?: string;
  readonly isLoading?: boolean;
  readonly loadingRowCount?: number;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  readonly emptyAction?: ReactNode;
  readonly onRowClick?: (row: TData) => void;
  readonly className?: string;
}

export function ReusableDataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  searchable = false,
  searchPlaceholder = "Search records...",
  searchValue,
  onSearchChange,
  toolbar,
  enableSorting = true,
  enablePagination = true,
  initialPageSize = DEFAULT_PAGE_SIZE,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  enableRowSelection = false,
  showSelectionColumn = enableRowSelection,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  renderRowActions,
  actionsHeaderLabel = "Actions",
  isLoading = false,
  loadingRowCount = 5,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  emptyAction,
  onRowClick,
  className,
}: ReusableDataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [internalGlobalFilter, setInternalGlobalFilter] = useState("");
  const [internalRowSelection, setInternalRowSelection] =
    useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const resolvedGlobalFilter =
    searchValue !== undefined ? searchValue : internalGlobalFilter;
  const resolvedRowSelection =
    controlledRowSelection !== undefined
      ? controlledRowSelection
      : internalRowSelection;

  const stableData = useMemo(() => [...data], [data]);

  const resolvedColumns = useMemo<ReadonlyArray<ReusableColumnDef<TData>>>(() => {
    const helper = createCrmColumnHelper<TData>();
    const list: ReusableColumnDef<TData>[] = [];

    if (enableRowSelection && showSelectionColumn) {
      list.push(
        helper.display({
          id: "__select__",
          enableSorting: false,
          enableGlobalFilter: false,
          header: ({ table }) => (
            <div
              className="flex items-center"
              onClick={(event) => event.stopPropagation()}
            >
              <Checkbox
                aria-label="Select all rows on page"
                checked={table.getIsAllPageRowsSelected()}
                indeterminate={
                  !table.getIsAllPageRowsSelected() &&
                  table.getIsSomePageRowsSelected()
                }
                onCheckedChange={(checked) =>
                  table.toggleAllPageRowsSelected(checked)
                }
              />
            </div>
          ),
          cell: ({ row }) => (
            <div
              className="flex items-center"
              onClick={(event) => event.stopPropagation()}
            >
              <Checkbox
                aria-label="Select row"
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onCheckedChange={(checked) => row.toggleSelected(checked)}
              />
            </div>
          ),
        }),
      );
    }

    list.push(...columns);

    if (renderRowActions) {
      list.push(
        helper.display({
          id: "__actions__",
          enableSorting: false,
          enableGlobalFilter: false,
          header: () => (
            <span className="block text-right">{actionsHeaderLabel}</span>
          ),
          cell: ({ row }) => (
            <div
              className="flex justify-end"
              onClick={(event) => event.stopPropagation()}
            >
              {renderRowActions(row.original)}
            </div>
          ),
        }),
      );
    }

    return list;
  }, [
    actionsHeaderLabel,
    columns,
    enableRowSelection,
    renderRowActions,
    showSelectionColumn,
  ]);

  const handleGlobalFilterChange = (nextValue: string) => {
    if (searchValue === undefined) {
      setInternalGlobalFilter(nextValue);
    }
    onSearchChange?.(nextValue);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const table = useTable({
    features: crmTableFeatures,
    data: stableData,
    columns: resolvedColumns,
    getRowId,
    enableSorting,
    enableGlobalFilter: searchable || searchValue !== undefined,
    enableRowSelection,
    manualPagination: !enablePagination,
    state: {
      sorting,
      globalFilter: resolvedGlobalFilter || undefined,
      pagination,
      rowSelection: resolvedRowSelection,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater(resolvedGlobalFilter)
          : updater;
      handleGlobalFilterChange(String(next ?? ""));
    },
    onRowSelectionChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater(resolvedRowSelection)
          : updater;
      if (controlledRowSelection === undefined) {
        setInternalRowSelection(next);
      }
      onRowSelectionChange?.(next);
    },
  });

  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;
  const columnCount = Math.max(table.getAllLeafColumns().length, 1);
  const totalRows = table.getFilteredRowModel().rows.length;
  const selectedCount = Object.keys(table.state.rowSelection).length;
  const pageCount = Math.max(table.getPageCount(), 1);
  const currentPageIndex = table.state.pagination.pageIndex;
  const currentPageSize = table.state.pagination.pageSize;
  const rangeStart =
    totalRows === 0 ? 0 : currentPageIndex * currentPageSize + 1;
  const rangeEnd = Math.min(
    (currentPageIndex + 1) * currentPageSize,
    totalRows,
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {searchable || toolbar ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {searchable ? (
            <SearchInput
              value={resolvedGlobalFilter}
              onValueChange={handleGlobalFilterChange}
              placeholder={searchPlaceholder}
              className="w-full sm:max-w-xs"
            />
          ) : (
            <div />
          )}
          {toolbar ? (
            <div className="flex flex-wrap items-center gap-2">{toolbar}</div>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <Table>
          <TableHeader className="bg-surface-subtle">
            {headerGroups.map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const canSort = enableSorting && header.column.getCanSort();
                  const sortDirection = header.column.getIsSorted();
                  const isSelectColumn = header.column.id === "__select__";
                  const isActionsColumn = header.column.id === "__actions__";

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "h-11 px-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase",
                        isSelectColumn && "w-10 pr-2",
                        isActionsColumn && "w-16 text-right",
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 rounded-sm text-left transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <table.FlexRender header={header} />
                          {sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : sortDirection === "desc" ? (
                            <ArrowDown className="size-3.5 text-primary" />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-50" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: loadingRowCount }).map((_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`}>
                  {Array.from({ length: columnCount }).map((__, cellIndex) => (
                    <TableCell
                      key={`skeleton-${rowIndex}-${cellIndex}`}
                      className="px-4 py-3"
                    >
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length > 0 ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  onClick={
                    onRowClick ? () => onRowClick(row.original) : undefined
                  }
                  className={cn(
                    "transition-colors",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "px-4 py-3 text-sm",
                        cell.column.id === "__select__" && "w-10 pr-2",
                        cell.column.id === "__actions__" && "w-16 text-right",
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="p-6">
                  <EmptyState
                    compact
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                    className="border-0 bg-transparent py-6"
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {enablePagination && !isLoading && totalRows > 0 ? (
          <div className="flex flex-col gap-3 border-t border-border bg-surface px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums">
                Showing{" "}
                <strong className="font-medium text-foreground">
                  {rangeStart}–{rangeEnd}
                </strong>{" "}
                of{" "}
                <strong className="font-medium text-foreground">
                  {totalRows}
                </strong>
              </span>
              {enableRowSelection && selectedCount > 0 ? (
                <span className="rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary tabular-nums">
                  {selectedCount} selected
                </span>
              ) : null}
              <div className="flex items-center gap-2">
                <span>Rows</span>
                <Select
                  value={String(currentPageSize)}
                  onValueChange={(nextSize) => {
                    if (nextSize) {
                      table.setPageSize(Number(nextSize));
                    }
                  }}
                >
                  <SelectTrigger size="sm" className="h-7 w-16 bg-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    {pageSizeOptions.map((optionSize) => (
                      <SelectItem key={optionSize} value={String(optionSize)}>
                        {optionSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <span className="tabular-nums">
                Page{" "}
                <strong className="font-medium text-foreground">
                  {currentPageIndex + 1}
                </strong>{" "}
                of{" "}
                <strong className="font-medium text-foreground">
                  {pageCount}
                </strong>
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!table.getCanPreviousPage()}
                  onClick={() => table.previousPage()}
                  className="h-7 px-2"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Prev</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!table.getCanNextPage()}
                  onClick={() => table.nextPage()}
                  className="h-7 px-2"
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
