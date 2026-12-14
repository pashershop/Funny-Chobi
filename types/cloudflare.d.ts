export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<{
    success: boolean;
    meta: { changes?: number; last_row_id?: number; duration?: number };
    results?: T[];
  }>;
  all<T = Record<string, unknown>>(): Promise<{
    success: boolean;
    results: T[];
    meta: { changes?: number; last_row_id?: number; duration?: number };
  }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  exec(query: string): Promise<unknown>;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export interface CloudflareEnv {
  DB: D1Database;
  ASSETS?: {
    fetch(request: Request | string): Promise<Response>;
  };
  SITE_URL?: string;
  APP_URL?: string;
  ADMIN_SETUP_SECRET?: string;
  SESSION_SECRET?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
}

export interface EventContext<Env = CloudflareEnv, P extends string = string> {
  request: Request;
  env: Env;
  params: Record<P, string | string[]>;
  waitUntil(promise: Promise<unknown>): void;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
  data: Record<string, unknown>;
}

export type PagesFunction<Env = CloudflareEnv, P extends string = string> = (
  context: EventContext<Env, P>
) => Response | Promise<Response>;
