import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({ name: "financas", version: "0.0.0" });

server.tool(
  "ping",
  "Verifica se o servidor MCP do app de finanças está respondendo.",
  async () => ({
    content: [{ type: "text", text: "pong" }],
  }),
);

// No stdio, stdout é o protocolo: logs só em stderr.
await server.connect(new StdioServerTransport());
console.error("financas-mcp: pronto");
