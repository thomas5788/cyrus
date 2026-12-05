import { writeFile } from 'node:fs/promises';

const CLIENT_SOURCE = new URL(
  '../telegram-tmux-channels/src/resources/client.ts',
  import.meta.url,
);
const CLIENT_OUTPUT = new URL('./hub-client.js', import.meta.url);

await buildHubClient();
await buildBrowserClient();

async function buildHubClient() {
  const bundle = await Bun.build({
    entrypoints: [CLIENT_SOURCE.pathname],
    target: 'node',
    format: 'esm',
    external: ['node:net'],
  });

  if (!bundle.success) {
    throw new AggregateError(bundle.logs, 'Hub client build failed');
  }

  const compiledClient = await bundle.outputs[0].text();
  await writeFile(CLIENT_OUTPUT, compiledClient);
}

async function buildBrowserClient() {
  const bundle = await Bun.build({
    entrypoints: [new URL('./ui/index.jsx', import.meta.url).pathname],
    target: 'browser',
    format: 'cjs',
    external: ['react', 'react/jsx-runtime'],
    jsx: { development: false },
    define: { 'process.env.NODE_ENV': '"production"' },
  });

  if (!bundle.success) {
    throw new AggregateError(bundle.logs, 'Browser client build failed');
  }

  const compiledClient = await bundle.outputs[0].text();
  const registration = `window.__ModuleLoader__.load({id:'@homelab/dsh-resources',factory(require){const module={exports:{}};\n${compiledClient}\nreturn module.exports;}});\n`;
  await writeFile(new URL('./client.js', import.meta.url), registration);
}
