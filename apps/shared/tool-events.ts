import { category, sendTelemetry, webProduct } from '../../analytics/telemetry.mjs';

const labels = {
  dottape: {
    en: 'Share validation outcomes and example download requests for this page only. No file details or playback data.',
    it: 'Condividi gli esiti delle verifiche e le richieste di download degli esempi solo per questa pagina. Sono esclusi i dettagli dei file e gli ascolti.',
    fr: 'Partager les résultats de validation et les demandes de téléchargement des exemples pour cette page seulement. Les détails des fichiers et les écoutes sont exclus.',
    es: 'Compartir los resultados de validación y las solicitudes de descarga de ejemplos solo para esta página. Se excluyen los detalles de archivos y las escuchas.',
  },
  studio: {
    en: 'Share export outcomes for this page only. No file details or playback data.',
    it: 'Condividi gli esiti delle esportazioni solo per questa pagina. Sono esclusi i dettagli dei file e gli ascolti.',
    fr: 'Partager les résultats des exportations pour cette page seulement. Les détails des fichiers et les écoutes sont exclus.',
    es: 'Compartir los resultados de exportación solo para esta página. Se excluyen los detalles de archivos y las escuchas.',
  },
};

type Outcome = 'tape_validation_succeeded' | 'tape_validation_failed' | 'example_tape_download_requested'
  | 'tape_export_succeeded' | 'tape_export_failed';

const logLabels = {
  en: {
    title: 'Transmission log', clear: 'Clear local log', empty: 'No results yet.',
    note: 'This page only. The server can accept a request without publishing a count.',
    accepted: 'Accepted by server', rejected: 'Unexpected server response', failed: 'Delivery unconfirmed',
    offline: 'Offline, discarded', skipped: 'Not sent',
  },
  it: {
    title: 'Registro degli invii', clear: 'Cancella registro locale', empty: 'Nessun esito disponibile.',
    note: 'Solo per questa pagina. Il server può accettare una richiesta senza pubblicare il conteggio.',
    accepted: 'Accettato dal server', rejected: 'Risposta del server inattesa', failed: 'Consegna non confermata',
    offline: 'Offline, scartato', skipped: 'Non inviato',
  },
  fr: {
    title: 'Journal des envois', clear: 'Effacer le journal local', empty: 'Aucun résultat pour le moment.',
    note: 'Pour cette page uniquement. Le serveur peut accepter une requête sans publier de décompte.',
    accepted: 'Accepté par le serveur', rejected: 'Réponse inattendue du serveur', failed: 'Envoi non confirmé',
    offline: 'Hors ligne, abandonné', skipped: 'Non envoyé',
  },
  es: {
    title: 'Registro de envíos', clear: 'Borrar registro local', empty: 'Aún no hay resultados.',
    note: 'Solo para esta página. El servidor puede aceptar una solicitud sin publicar el recuento.',
    accepted: 'Aceptado por el servidor', rejected: 'Respuesta inesperada del servidor', failed: 'Entrega sin confirmar',
    offline: 'Sin conexión, descartado', skipped: 'No enviado',
  },
};

export function toolEvents(product: keyof typeof labels, host: Element, browser = window) {
  const { navigator, document, location } = browser;
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  if (webProduct(location.origin) !== product || privacy.globalPrivacyControl ||
      [navigator.doNotTrack, (browser as Window & { doNotTrack?: string }).doNotTrack, privacy.msDoNotTrack]
        .some(value => ['1', 'yes', 1].includes(value ?? ''))) return;

  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.autocomplete = 'off';
  const language = document.documentElement.lang as keyof typeof labels.dottape;
  label.append(box, ' ', labels[product][language] ?? labels[product].en);
  const copy = logLabels[language] ?? logLabels.en;
  const log = document.createElement('details');
  log.className = 'tool-transmissions';
  log.hidden = true;
  const heading = document.createElement('summary');
  heading.textContent = copy.title;
  const destination = document.createElement('code');
  destination.textContent = location.origin + '/api/analytics/events/v1';
  const notice = document.createElement('p');
  notice.textContent = copy.note;
  const results = document.createElement('div');
  results.setAttribute('role', 'status');
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = copy.clear;
  log.append(heading, destination, notice, results, clear);
  host.append(label, log);

  // Replace the map so a late reply cannot repopulate a cleared log.
  let counts = new Map<string, number>();
  function reset() {
    counts = new Map();
    results.textContent = copy.empty;
  }
  clear.onclick = reset;

  let permission: symbol | undefined;
  box.onchange = event => {
    permission = box.checked && event.isTrusted ? Symbol() : undefined;
    reset();
    log.hidden = !permission;
    log.open = false;
  };
  browser.addEventListener('pagehide', () => {
    permission = undefined;
    box.checked = false;
    log.hidden = true;
    log.open = false;
    reset();
  });

  // Capture permission at the start. Never count work spanning a withdrawal.
  return (action: Event) => {
    if (!permission || !box.checked || !action.isTrusted) return;
    const grant = permission;
    let reported = false;
    return (outcome: Outcome) => {
      if (reported || !box.checked || grant !== permission) return;
      reported = true;
      if (category({schemaVersion: 1, product, platform: 'web', distribution: 'web', event: outcome}) !== 'product') return;
      const active = counts;
      void sendTelemetry(outcome, { product: true }, browser).then(status => {
        if (active !== counts || grant !== permission || !box.checked) return;
        const key = outcome + ' · ' + copy[status];
        counts.set(key, (counts.get(key) ?? 0) + 1);
        results.replaceChildren(...Array.from(counts.keys()).sort().map(name => {
          const line = document.createElement('p');
          line.textContent = name + ' × ' + counts.get(name);
          return line;
        }));
      }).catch(() => { /* Never interrupt the tool for a log rendering failure. */ });
    };
  };
}
