// Local preview only. The hosted Worker lives in the private Studio backend.
import { telemetry } from '../api/observatory/telemetry.mjs';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/analytics/events/v1') return env.ASSETS.fetch(request);
    if (url.origin !== 'https://studio.dottape.dev') return new Response(null,{status:404});
    return telemetry(request, env);
  },
};
