/** Shared types and constants for 启明 (qiming). */

export const PRODUCT_DISPLAY_NAME = "启明";
export const PRODUCT_SLUG = "qiming";

export type TenantId = string & { readonly __brand: "TenantId" };
export type UserId = string & { readonly __brand: "UserId" };

export type TenantRole = "owner" | "admin" | "member";

export interface TenantRef {
  id: TenantId;
  slug: string;
  displayName: string;
}

export interface HealthResponse {
  ok: true;
  service: string;
  product: typeof PRODUCT_SLUG;
  version: string;
}

export function healthPayload(service: string, version = "0.1.0"): HealthResponse {
  return { ok: true, service, product: PRODUCT_SLUG, version };
}
