import { createExampleEchoComponent } from "@qiming/mcp-example-echo";
import { McpBroker } from "@qiming/mcp-protocol";
import { assertNoArbitraryShell } from "@qiming/security-policy";

/** Desktop tool broker: Phase-1 allowlists example-echo only. */
export function createDesktopToolBroker(): McpBroker {
  const broker = new McpBroker(["example-echo"]);
  broker.register(createExampleEchoComponent());
  return broker;
}

export function rejectShell(command: string | null | undefined): void {
  assertNoArbitraryShell(command);
}
