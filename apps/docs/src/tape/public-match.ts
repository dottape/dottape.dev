import { demos } from '../../registry/pins.mjs';

type Catalog = { editions: { digest: string; replicas: { archive: string; bytes: number }[] }[] };

// Never query the registry with file-derived data. A recognized public archive
// may have been withdrawn since the last site build, so require a current replica.
export async function publicMatch(file: Blob, edition: string, signal: AbortSignal) {
  const pin = demos.find(item => item.bytes === file.size && item.edition === edition);
  if (!pin || signal.aborted) return;
  try {
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const archive = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (archive !== pin.archive || signal.aborted) return;
    const response = await fetch('https://api.dottape.dev/api/registry/v1/catalog', {
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store', signal,
    });
    if (response.status !== 200 || response.redirected) return;
    const catalog = await response.json() as Catalog;
    if (!signal.aborted && catalog.editions.some(item => item.digest === pin.edition &&
      item.replicas.some(replica => replica.archive === archive && replica.bytes === file.size))) return pin.edition;
  } catch {
    // Registry availability must never gate inspection or playback.
    return;
  }
}
