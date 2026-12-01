export type ID = string;

export type ISODateString = string;

export type SortDirection = "asc" | "desc";

export type StatusTone =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info"
  | "destructive"
  | "muted";

export interface SelectOption<TValue extends string = string> {
  readonly label: string;
  readonly value: TValue;
  readonly description?: string;
}

export interface PaginationParams {
  readonly page: number;
  readonly pageSize: number;
}

export interface PaginatedResult<TItem> {
  readonly items: readonly TItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

export interface DateRangeFilter {
  readonly from?: ISODateString;
  readonly to?: ISODateString;
}

