/**
 * Phase-1 security policy for 启明.
 * Controlled tools / MCP ONLY — forbid arbitrary local shell and arbitrary code execution.
 */

export type Permission =
  | "net:https"
  | "fs:workspace-read"
  | "fs:workspace-write"
  | "trellis:allowlisted-cli";

/** Explicitly denied capability names (never grant). */
export const FORBIDDEN_CAPABILITIES = [
  "shell:arbitrary",
  "code:eval",
  "code:arbitrary-exec",
  "fs:unrestricted",
] as const;

export type ForbiddenCapability = (typeof FORBIDDEN_CAPABILITIES)[number];

export interface ToolRequest {
  componentId: string;
  toolName: string;
  permissions: Permission[];
}

export class SecurityPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SecurityPolicyError";
  }
}

const ALLOWED_PERMISSIONS = new Set<Permission>([
  "net:https",
  "fs:workspace-read",
  "fs:workspace-write",
  "trellis:allowlisted-cli",
]);

export function assertNoForbiddenCapabilities(raw: string[]): void {
  for (const cap of raw) {
    if ((FORBIDDEN_CAPABILITIES as readonly string[]).includes(cap)) {
      throw new SecurityPolicyError(`Forbidden capability: ${cap}`);
    }
    if (cap.startsWith("shell:") || cap.startsWith("code:")) {
      throw new SecurityPolicyError(`Capability class not allowed in Phase-1: ${cap}`);
    }
  }
}

export function assertPermissionsClosed(permissions: string[]): asserts permissions is Permission[] {
  assertNoForbiddenCapabilities(permissions);
  for (const p of permissions) {
    if (!ALLOWED_PERMISSIONS.has(p as Permission)) {
      throw new SecurityPolicyError(`Unknown or disallowed permission: ${p}`);
    }
  }
}

export function assertToolAllowed(
  request: ToolRequest,
  allowlist: ReadonlySet<string>,
): void {
  if (!allowlist.has(request.componentId)) {
    throw new SecurityPolicyError(`MCP component not allowlisted: ${request.componentId}`);
  }
  assertPermissionsClosed(request.permissions);
}

/**
 * Reject free-form shell. Phase-1 has no arbitrary shell tool.
 */
export function assertNoArbitraryShell(command: string | null | undefined): void {
  if (command != null && String(command).trim() !== "") {
    throw new SecurityPolicyError(
      "Arbitrary local shell is forbidden in Phase-1 (controlled MCP tools only).",
    );
  }
}

/**
 * Ensure a relative path has no traversal segments.
 * Full absolute resolution belongs in the Electron main broker (Node path).
 */
export function assertSafeRelativePath(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, "/");
  if (
    normalized.startsWith("/") ||
    normalized.includes("://") ||
    normalized.split("/").some((part) => part === "..")
  ) {
    throw new SecurityPolicyError(`Unsafe path: ${relativePath}`);
  }
  return normalized;
}
