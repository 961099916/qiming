import {
  assertPermissionsClosed,
  type Permission,
  SecurityPolicyError,
} from "@qiming/security-policy";

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
}

export interface McpComponentManifest {
  id: string;
  name: string;
  version: string;
  permissions: Permission[];
  tools: McpToolDefinition[];
}

export interface McpToolHandler {
  (toolName: string, input: unknown): Promise<unknown>;
}

export interface McpComponent {
  manifest: McpComponentManifest;
  invoke: McpToolHandler;
}

export function validateManifest(manifest: McpComponentManifest): McpComponentManifest {
  if (!manifest.id || !manifest.version || !manifest.name) {
    throw new SecurityPolicyError("MCP manifest missing id/name/version");
  }
  assertPermissionsClosed(manifest.permissions);
  if (!Array.isArray(manifest.tools) || manifest.tools.length === 0) {
    throw new SecurityPolicyError("MCP manifest must declare at least one tool");
  }
  for (const tool of manifest.tools) {
    if (!tool.name) {
      throw new SecurityPolicyError("MCP tool missing name");
    }
  }
  return manifest;
}

/** In-process broker stub used by desktop Phase-1. */
export class McpBroker {
  private readonly components = new Map<string, McpComponent>();
  private readonly allowlist: Set<string>;

  constructor(allowlist: Iterable<string>) {
    this.allowlist = new Set(allowlist);
  }

  register(component: McpComponent): void {
    validateManifest(component.manifest);
    if (!this.allowlist.has(component.manifest.id)) {
      throw new SecurityPolicyError(`Cannot register non-allowlisted component: ${component.manifest.id}`);
    }
    this.components.set(component.manifest.id, component);
  }

  async invoke(componentId: string, toolName: string, input: unknown): Promise<unknown> {
    const component = this.components.get(componentId);
    if (!component) {
      throw new SecurityPolicyError(`Unknown MCP component: ${componentId}`);
    }
    const tool = component.manifest.tools.find((t) => t.name === toolName);
    if (!tool) {
      throw new SecurityPolicyError(`Unknown tool ${toolName} on ${componentId}`);
    }
    return component.invoke(toolName, input);
  }

  list(): McpComponentManifest[] {
    return [...this.components.values()].map((c) => c.manifest);
  }
}
