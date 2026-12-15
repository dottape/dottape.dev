// The same public, privacy-limited CSV feeds the four HTML and Markdown reports.
// Use a fixed vocabulary and integer cents. Never interpolate arbitrary CSV fields.
const copy = {
  header: ['Reference | Expense | Paid on | Amount | Status', 'Rif. | Spesa | Pagata il | Importo | Stato',
    'Réf. | Dépense | Paiement | Montant | Statut', 'Ref. | Gasto | Fecha de pago | Importe | Estado'],
  domain: ['Domain registration', 'Registrazione dominio', 'Enregistrement du domaine', 'Registro del dominio'],
  infrastructure: ['Hosting and services', 'Hosting e servizi', 'Hébergement et services', 'Alojamiento y servicios'],
  minting: ['Minting fees', 'Commissioni di mint', 'Frais de création des jetons', 'Comisiones de acuñación'],
  contract: ['Contract deployment', 'Pubblicazione contratto', 'Déploiement du contrat', 'Despliegue del contrato'],
  legal: ['Legal review', 'Consulenza legale', 'Conseil juridique', 'Asesoría jurídica'],
  pending: ['To verify', 'Da verificare', 'À vérifier', 'Por verificar'],
  no_activity: ['No mints', 'Nessun mint', 'Aucun jeton émis', 'Sin acuñaciones'],
  paid: ['Verified', 'Verificata', 'Vérifiée', 'Verificado'],
  total: ['Total paid', 'Totale pagato', 'Total payé', 'Total pagado'],
  partial: ['Documented subtotal', 'Subtotale documentato', 'Sous-total documenté', 'Subtotal documentado'],
  missing: ['Total spending is still unknown.', 'La spesa totale è ancora da verificare.',
    'Le total des dépenses reste à vérifier.', 'El gasto total sigue pendiente de verificación.'],
  updated: ['As of', 'Aggiornato al', 'Au', 'Actualizado al'],
};

function date(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

export function expenseReport(csv, lang) {
  const index = ['en', 'it', 'fr', 'es'].indexOf(lang);
  const t = key => copy[key][index];
  const euro = new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' });
  const [header, ...lines] = csv.trimEnd().split(/\r?\n/);
  if (header !== 'id,as_of,paid_on,category,status,amount_eur,reference' || !lines.length) {
    throw new Error('Invalid Open Finance columns or empty ledger');
  }
  const ids = new Set();
  let total = 0, pending = false, asOf = '';
  const rows = lines.map(line => {
    const fields = line.split(',');
    const [id, snapshot, paidOn, category, status, amount, ref] = fields;
    const validPayment = status === 'paid' && date(paidOn) && paidOn <= snapshot &&
      /^(0|[1-9]\d{0,8})\.\d{2}$/.test(amount) && Number(amount) > 0 && /^REF-\d{4,10}$/.test(ref);
    const unbilled = status === 'no_activity' && category === 'minting' && amount === '0.00';
    if (fields.length !== 7 || ids.has(id) || !/^OF-\d{3,8}$/.test(id) || !date(snapshot) ||
        !['domain', 'infrastructure', 'minting', 'contract', 'legal'].includes(category) ||
        !(validPayment || (!paidOn && !ref && (unbilled || (status === 'pending' && amount === ''))))) {
      throw new Error('Invalid Open Finance record on line ' + (ids.size + 2));
    }
    ids.add(id);
    if (snapshot > asOf) asOf = snapshot;
    if (status === 'pending') pending = true;
    const cents = amount ? Number(amount.replace('.', '')) : 0;
    total += cents;
    if (!Number.isSafeInteger(total)) throw new Error('Open Finance total out of range');
    const label = ref ? id + ' · ' + ref : id;
    return '| ' + [label, t(category), paidOn || '—', amount ? euro.format(cents / 100) : '—', t(status)].join(' | ') + ' |';
  });
  return [
    '**' + t('updated') + ' ' + asOf + '**', '',
    '| ' + t('header') + ' |', '| --- | --- | --- | ---: | --- |', ...rows, '',
    '**' + t(pending ? 'partial' : 'total') + ' · ' + euro.format(total / 100) + '**' + (pending ? ' ' + t('missing') : ''),
  ].join('\n');
}
