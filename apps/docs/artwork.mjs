// Translate the annotations on the drawing. Record titles and artwork belong to the edition.
const annotations = {
  '01 / FRONT VIEW': ['01 / FRONTE', '01 / FACE', '01 / FRENTE'],
  '02 / PROFILE': ['02 / PROFILO', '02 / PROFIL', '02 / PERFIL'],
  'ON THE FERRY': ['SUL TRAGHETTO', 'SUR LE FERRY', 'EN EL FERRY'],
  'ON THE PIER': ['SUL MOLO', 'SUR LA JETÉE', 'EN EL MUELLE'],
  '01 / THE HORN SOUNDS': ['01 / SUONA LA SIRENA', '01 / LA SIRÈNE RETENTIT', '01 / SUENA LA SIRENA'],
  '02 / THE HORN FADES': ['02 / LA SIRENA SI ATTENUA', '02 / LA SIRÈNE S’ÉLOIGNE', '02 / LA SIRENA SE APAGA'],
  'Sequence &amp; credits': ['Ordine e crediti', 'Ordre et crédits', 'Orden y créditos'],
  'Side A, then Side B': ['Lato A, poi lato B', 'Face A puis face B', 'Cara A y luego B'],
  'Recordings': ['Registrazioni', 'Enregistrements', 'Grabaciones'],
  'Author signatures': ['Firme degli autori', 'Signatures', 'Firmas de autor'],
  'Optional · Ed25519': ['Opzionali · Ed25519', 'Facultatif · Ed25519', 'Opcional · Ed25519'],
};
const cassette = {
  it: ['Harbour Lights · Musicassetta', 'Vista frontale e laterale della musicassetta. Il lato A è Leaving e il lato B è Staying. Quote indicative.'],
  fr: ['Harbour Lights · Cassette audio', 'Vues de face et de profil. Leaving sur la face A et Staying sur la face B. Dimensions indicatives.'],
  es: ['Harbour Lights · Casete compacto', 'Vistas frontal y lateral. Leaving en la cara A y Staying en la B. Dimensiones orientativas.'],
};

export function localDrawing(svg, lang, [title, alt] = cassette[lang] ?? []) {
  if (lang === 'en') return svg;
  const index = ['it', 'fr', 'es'].indexOf(lang);
  return svg.replace(/(<title[^>]*>).*?(<\/title>)/, (_, open, close) => open + title + close)
    .replace(/(<desc[^>]*>).*?(<\/desc>)/, (_, open, close) => open + alt + close)
    .replace(/>([^<>]+)<\/text>/g, (_, text) => '>' + (annotations[text]?.[index] ?? text) + '</text>');
}
