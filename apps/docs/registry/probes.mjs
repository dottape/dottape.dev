export async function get(transport, url, status, limit, headers = {}, onChunk) {
  const response = await transport(url, {
    headers, redirect: 'manual', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15000),
  });
  if (response.status !== status || response.redirected || !response.body ||
      Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new Error('Unexpected node response.');
  }
  const data = onChunk ? null : new Uint8Array(limit);
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > limit) throw new Error('Oversized node response.');
    if (onChunk) onChunk(chunk);
    else data.set(chunk, size - chunk.length);
  }
  return { size, data: data?.subarray(0, size), headers: response.headers };
}

// A peer can also use this probe without access to the catalog database.
// Read only the two gauges defined by the pilot. Never retain arbitrary diagnostic labels.
export async function health(transport, origin) {
  try {
    const live = await get(transport, origin + '/healthz', 200, 1024);
    if (JSON.parse(new TextDecoder().decode(live.data)).ok !== true) return 'unreachable';
  } catch { return 'unreachable'; }
  try {
    const ready = await get(transport, origin + '/readyz', 200, 1024);
    if (JSON.parse(new TextDecoder().decode(ready.data)).ready !== true) return 'degraded';
    const metrics = await get(transport, origin + '/metrics', 200, 8192);
    const lines = new TextDecoder().decode(metrics.data).split(/\r?\n/);
    for (const name of ['dottape_node_live', 'dottape_node_ready']) {
      const samples = lines.filter(line => line.startsWith(name + ' '));
      if (samples.length !== 1 || samples[0] !== name + ' 1') return 'degraded';
    }
    return 'ready';
  } catch { return 'degraded'; }
}
