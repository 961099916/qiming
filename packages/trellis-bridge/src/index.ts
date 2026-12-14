import { SecurityPolicyError } from "@qiming/security-policy";

/**
 * Trellis integration adapters — patterns adapted from 九夏; no secrets.
 * Phase-1: detect .trellis and expose stub metadata; CLI calls must be allowlisted.
 */

export const TRELLIS_DIR = ".trellis";

/** Only these trellis argv shapes may be invoked from the desktop broker later. */
export const ALLOWLISTED_TRELLIS_ARGV: ReadonlyArray<ReadonlyArray<string>> = [
  ["--version"],
  ["channel", "list"],
  ["channel", "list", "--all"],
];

export interface TrellisProjectInfo {
  root: string;
  hasTrellis: boolean;
  workflowPresent: boolean;
  configPresent: boolean;
}

export function isAllowlistedTrellisArgv(argv: string[]): boolean {
  return ALLOWLISTED_TRELLIS_ARGV.some(
    (allowed) =>
      allowed.length === argv.length && allowed.every((part, i) => part === argv[i]),
  );
}

export function assertAllowlistedTrellisArgv(argv: string[]): void {
  if (!isAllowlistedTrellisArgv(argv)) {
    throw new SecurityPolicyError(
      `trellis argv not allowlisted (Phase-1 controlled CLI only): ${argv.join(" ")}`,
    );
  }
}

/**
 * Pure stub: callers pass whether paths exist (Electron main supplies FS).
 */
export function describeTrellisProject(input: {
  root: string;
  hasTrellisDir: boolean;
  hasWorkflow: boolean;
  hasConfig: boolean;
}): TrellisProjectInfo {
  return {
    root: input.root,
    hasTrellis: input.hasTrellisDir,
    workflowPresent: input.hasWorkflow,
    configPresent: input.hasConfig,
  };
}
