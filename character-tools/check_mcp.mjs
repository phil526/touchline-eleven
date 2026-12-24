// Exercise the local stdio bridge without granting editor access.
import { Client } from './vendor/humanoit/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { StdioClientTransport } from './vendor/humanoit/node_modules/@modelcontextprotocol/sdk/dist/esm/client/stdio.js';
import assert from 'node:assert/strict';
const client = new Client({name:'character-tools-check',version:'1.0.0'});
const transport = new StdioClientTransport({
  command:process.execPath,
  args:['vendor/humanoit/mcp/server.mjs','http://localhost:5848'],
});
try {
  await client.connect(transport);
  const {tools} = await client.listTools();
  assert(tools.some(tool => tool.name === 'humanoit_pair'));
  console.log('Humanoit MCP ready for pairing', client.getServerVersion());
} finally {
  await client.close();
}
