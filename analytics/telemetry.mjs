import schema from './telemetry-v1.json' with { type: 'json' };

const webProducts = new Map([
  ['https://dottape.dev','dottape'],
  ['https://studio.dottape.dev','studio'],
  ['https://unstream.app','unstream'],
]);
export const telemetryURL = 'https://api.dottape.dev/api/analytics/events/v1';
export const webProduct = origin => webProducts.get(origin);
const matches = (branch, data) => Object.entries(branch.properties)
  .every(([key, {enum: allowed}]) => allowed.includes(data[key]));

// The schema owns the closed vocabulary. Keep the two branch checks separate.
export function category(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      !schema.required.every(k => Object.hasOwn(data,k)) ||
      Object.keys(data).some(k => !Object.hasOwn(schema.properties,k)) ||
      data.schemaVersion !== schema.properties.schemaVersion.const ||
      !schema.anyOf.some(branch => matches(branch,data))) return null;
  const branch = schema.oneOf.find(b => matches(b,data));
  if (!branch) return null;
  if (branch.required) {
    if (data.completionPolicyVersion !== schema.properties.completionPolicyVersion.const) return null;
  } else if (Object.hasOwn(data,'completionPolicyVersion')) return null;
  return branch.title;
}

// Await only in tests. No browser storage, queued retry or unload beacon.
export async function sendTelemetry(event, choices, browser = globalThis) {
  try {
    const {navigator,location} = browser;
    const product = webProduct(location.origin);
    if (!product || !navigator || navigator.globalPrivacyControl ||
        [navigator.doNotTrack,browser.doNotTrack,navigator.msDoNotTrack].some(v => ['1','yes',1].includes(v))) return 'skipped';
    const data = {schemaVersion:1, product, platform:'web', distribution:'web', event};
    if (schema.oneOf.some(b => b.required && matches(b,data))) data.completionPolicyVersion = 1;
    const key = category(data);
    if (!key || choices?.[key] !== true) return 'skipped';
    if (navigator.onLine === false) return 'offline';
    const response = await browser.fetch(telemetryURL, {
      method:'POST', mode:'cors', credentials:'omit', referrerPolicy:'no-referrer',
      redirect:'error', cache:'no-store', signal:AbortSignal.timeout(3000),
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(data),
    });
    return response.status === 204 ? 'accepted' : 'rejected';
  } catch { return 'failed'; }
}
