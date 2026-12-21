import { category } from '../../../analytics/telemetry.mjs';
import schema from '../../../analytics/telemetry-v1.json' with {type:'json'};

const tests = new Set(['testflight','internal_testing','closed_testing','open_testing']);
export const productionChannels = [...new Set(schema.anyOf.flatMap(branch=>branch.properties.distribution.enum))]
  .filter(name=>!tests.has(name));

// The same channel policy applies at admission and when checking aggregate rows.
// Only opted-in iPhone listening is eligible from TestFlight. The channel is
// a client claim, never an identity or proof of authentic distribution.
export function allowedEvent(data, development=false) {
  const kind=category(data);
  if (!kind) return false;
  if (development) return data.platform==='web' || tests.has(data.distribution);
  if (data.distribution==='testflight') {
    return data.product==='unstream' && data.platform==='ios' && kind==='listening';
  }
  return productionChannels.includes(data.distribution);
}
