const messages = {
  en: ['Data unavailable', 'Sponsored copies', 'Fees', 'Estimated value', 'Estimated balance', 'Through', 'Checked', 'Pending review', 'Update delayed', 'No verified charges'],
  it: ['Dati non disponibili', 'Copie finanziate', 'Commissioni', 'Controvalore stimato', 'Residuo stimato', 'Dati fino al', 'Controllo del', 'Da verificare', 'Aggiornamento in ritardo', 'Nessun addebito verificato'],
  fr: ['Données indisponibles', 'Exemplaires financés', 'Frais', 'Contre-valeur estimée', 'Solde estimé', 'Données au', 'Contrôle du', 'À vérifier', 'Mise à jour en retard', 'Aucun paiement vérifié'],
  es: ['Datos no disponibles', 'Copias financiadas', 'Comisiones', 'Valor estimado', 'Saldo estimado', 'Datos hasta el', 'Revisión del', 'Por verificar', 'Actualización retrasada', 'Ningún cargo verificado'],
};

// Build-time text is also the accessible fallback when a source has no usable snapshot.
export function reportLines(lang, { base, cloudflare } = {}) {
  const [unavailable, copies, fees, estimate, balance, through, checked, review, stale, empty] = messages[lang];
  const format = (n, digits = 0) => n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const stamp = time => new Date(time * 1000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const lines = [['Base', unavailable], ['Cloudflare', unavailable]];
  if (base) {
    const wei = base.wei.padStart(19, '0');
    const eth = wei.slice(0, -18) + (lang === 'en' ? '.' : ',') + wei.slice(-18);
    lines[0] = ['Base', copies + ' ' + format(base.copies) + ' / ' + format(base.target),
      fees + ' ' + eth + ' ETH', estimate + ' ' + format(base.spentMicroEur / 1e6, 6) + ' EUR'];
    if (base.approvedCents !== null) {
      lines[0].push(balance + ' ' + format(base.remainingMicroEur / 1e6, 6) + ' / ' + format(base.approvedCents / 100, 2) + ' EUR');
    }
    lines[0].push(through + ' ' + stamp(base.through));
    if (base.stale) lines[0].push(stale);
  }
  if (cloudflare) {
    const totals = cloudflare.totals.map(({ currency, cents }) => format(cents / 100, 2) + ' ' + currency);
    lines[1] = ['Cloudflare', totals.length ? totals.join(' · ') : empty, checked + ' ' + stamp(cloudflare.updated)];
    if (cloudflare.pending) lines[1].push(review);
    if (cloudflare.stale) lines[1].push(stale);
  }
  return lines.map(line => line.join(' · '));
}
