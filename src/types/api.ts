/** These mirror the API as it is, in snake_case (ADR-016). */
export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface Paginated<T> {
  success: true;
  message: string;
  data: T[];
  meta: PageMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiError {
  success: false;
  message: string;
  /** Stable. Act on this, never on `message`. */
  code: string;
  errors?: FieldError[];
  request_id: string;
}

export interface ListQuery {
  page?: number;
  limit?: number;
}
