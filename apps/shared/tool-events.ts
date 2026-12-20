import { sendTelemetry, webProduct } from '../../analytics/telemetry.mjs';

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
  host.append(label);

  let permission: symbol | undefined;
  box.onchange = event => {
    permission = box.checked && event.isTrusted ? Symbol() : undefined;
  };
  browser.addEventListener('pagehide', () => {
    permission = undefined;
    box.checked = false;
  });

  // Capture permission at the start. Never count work spanning a withdrawal.
  return (action: Event) => {
    if (!permission || !box.checked || !action.isTrusted) return;
    const grant = permission;
    let reported = false;
    return (outcome: Outcome) => {
      if (reported || !box.checked || grant !== permission) return;
      reported = true;
      void sendTelemetry(outcome, { product: true }, browser);
    };
  };
}
