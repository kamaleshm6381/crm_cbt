"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState<{
    readonly hasOverflow: boolean;
    readonly canScrollLeft: boolean;
    readonly canScrollRight: boolean;
    readonly progressPct: number;
  }>({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
    progressPct: 0,
  });

  const syncScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 4;
    const current = el.scrollLeft;
    const canScrollLeft = current > 2;
    const canScrollRight = current < maxScroll - 2;
    const progressPct =
      maxScroll > 0 ? Math.min(100, Math.max(0, (current / maxScroll) * 100)) : 0;

    setScrollState((prev) => {
      if (
        prev.hasOverflow === hasOverflow &&
        prev.canScrollLeft === canScrollLeft &&
        prev.canScrollRight === canScrollRight &&
        Math.abs(prev.progressPct - progressPct) < 1
      ) {
        return prev;
      }
      return {
        hasOverflow,
        canScrollLeft,
        canScrollRight,
        progressPct,
      };
    });
  }, []);

  const scrollHorizontally = useCallback((direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) {
      return;
    }
    const step = Math.max(260, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  }, []);

  const handleTrackClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const el = scrollContainerRef.current;
      if (!el) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) {
        return;
      }
      const ratio = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width),
      );
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      el.scrollTo({ left: maxScroll * ratio, behavior: "smooth" });
    },
    [],
  );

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

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      return;
    }
    const rafId = window.requestAnimationFrame(syncScrollState);
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncScrollState);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", syncScrollState);
      };
    }
    const observer = new ResizeObserver(syncScrollState);
    observer.observe(el);
    const tableEl = el.querySelector("table");
    if (tableEl) {
      observer.observe(tableEl);
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [syncScrollState, rows.length, columnCount, isLoading]);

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

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card">
        {scrollState.hasOverflow && !isLoading && rows.length > 0 ? (
          <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/40 px-4 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                Columns View
              </span>
              <div
                role="slider"
                tabIndex={0}
                aria-label="Horizontal table scroll position"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(scrollState.progressPct)}
                onClick={handleTrackClick}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    scrollHorizontally("left");
                  } else if (event.key === "ArrowRight") {
                    event.preventDefault();
                    scrollHorizontally("right");
                  }
                }}
                title="Click along bar to jump left or right"
                className="relative h-2 max-w-56 flex-1 cursor-pointer overflow-hidden rounded-full bg-primary/15"
              >
                <div
                  className="h-full w-1/3 rounded-full bg-primary transition-[transform] duration-150 ease-out"
                  style={{
                    transform: `translateX(${scrollState.progressPct * 2}%)`,
                  }}
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!scrollState.canScrollLeft}
                onClick={() => scrollHorizontally("left")}
                aria-label="Scroll table columns left"
                className="size-6.5 rounded-lg border-border/80 bg-surface shadow-xs disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!scrollState.canScrollRight}
                onClick={() => scrollHorizontally("right")}
                aria-label="Scroll table columns right"
                className="size-6.5 rounded-lg border-border/80 bg-surface shadow-xs disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        ) : null}

        <Table
          containerRef={scrollContainerRef}
          onContainerScroll={syncScrollState}
        >
          <TableHeader className="bg-surface-subtle/70">
            {headerGroups.map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-b border-border/80 hover:bg-transparent"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = enableSorting && header.column.getCanSort();
                  const sortDirection = header.column.getIsSorted();
                  const isSelectColumn = header.column.id === "__select__";
                  const isActionsColumn = header.column.id === "__actions__";

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "h-11 px-4 text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase",
                        isSelectColumn && "w-10 pl-4 pr-2",
                        isActionsColumn &&
                          cn(
                            "w-16 pl-2 pr-4 text-right",
                            scrollState.hasOverflow &&
                              "sticky right-0 z-10 border-l border-border/70 bg-surface-subtle/95 backdrop-blur-xs",
                          ),
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 rounded-sm text-left whitespace-nowrap transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <table.FlexRender header={header} />
                          {sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 shrink-0 text-primary" />
                          ) : sortDirection === "desc" ? (
                            <ArrowDown className="size-3.5 shrink-0 text-primary" />
                          ) : (
                            <ArrowUpDown className="size-3.5 shrink-0 opacity-45" />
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
                    "group/row border-b border-border/65 transition-colors hover:bg-[#F8F7FC] data-[state=selected]:bg-[#F1EFFF]/75 dark:hover:bg-white/[0.03]",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {row.getAllCells().map((cell) => {
                    const isSelectCell = cell.column.id === "__select__";
                    const isActionsCell = cell.column.id === "__actions__";

                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "px-4 py-3 text-[13.5px] leading-5",
                          isSelectCell && "w-10 pl-4 pr-2",
                          isActionsCell &&
                            cn(
                              "w-16 pl-2 pr-4 text-right",
                              scrollState.hasOverflow &&
                                "sticky right-0 z-10 border-l border-border/65 bg-card/95 backdrop-blur-xs transition-colors group-hover/row:bg-[#F8F7FC] group-data-[state=selected]/row:bg-[#F1EFFF]/90 dark:group-hover/row:bg-[#191d3f]",
                            ),
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    );
                  })}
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
