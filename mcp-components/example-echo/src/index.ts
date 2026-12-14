import type { McpComponent } from "@qiming/mcp-protocol";
import { validateManifest } from "@qiming/mcp-protocol";

/** Example controlled MCP component: echo only — no FS/net/shell. */

export const exampleEchoManifest = validateManifest({
  id: "example-echo",
  name: "Example Echo",
  version: "0.1.0",
  permissions: [],
  tools: [
    {
      name: "echo",
      description: "Return the provided message unchanged.",
      inputSchema: {
        type: "object",
        properties: { message: { type: "string" } },
        required: ["message"],
      },
      outputSchema: {
        type: "object",
        properties: { message: { type: "string" } },
        required: ["message"],
      },
    },
  ],
});

export function createExampleEchoComponent(): McpComponent {
  return {
    manifest: exampleEchoManifest,
    async invoke(toolName, input) {
      if (toolName !== "echo") {
        throw new Error(`Unknown tool: ${toolName}`);
      }
      const message =
        input && typeof input === "object" && "message" in input
          ? String((input as { message: unknown }).message)
          : "";
      return { message };
    },
  };
}
