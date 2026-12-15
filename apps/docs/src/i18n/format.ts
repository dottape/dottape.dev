import type { Language } from './languages';

export const format = {
  en: {
    title: 'DotTape — Open format for digital cassettes',
    definition: 'DotTape is an open format for digital cassettes. A .tape file preserves an album or mixtape on two finite sides, including the pauses and the turn.',
    status: 'The current draft is v0.2. Studio already exports Opus and FLAC tapes. We invite the community to test them in other players.',
    glossary: 'Glossary',
    preview: 'The Harbour Lights cassette, front and side views',
    skip: 'Skip to content',
  },
  it: {
    title: 'DotTape — Formato aperto per musicassette digitali',
    definition: 'DotTape è un formato aperto per musicassette digitali. Un file .tape conserva un album o un mixtape su due lati di durata limitata, comprese le pause e il cambio di lato.',
    status: 'La bozza attuale è la v0.2. Studio esporta già cassette in Opus e FLAC. Invitiamo la community a provarle con altri lettori.',
    glossary: 'Glossario',
    preview: 'La musicassetta Harbour Lights vista di fronte e di lato',
    skip: 'Vai al contenuto',
  },
  fr: {
    title: 'DotTape — Format ouvert de cassette numérique',
    definition: 'DotTape est un format ouvert de cassette numérique. Un fichier .tape conserve un album ou une mixtape sur deux faces de durée limitée, avec les pauses et le changement de face.',
    status: 'La version de travail actuelle est la v0.2. Studio exporte déjà des cassettes en Opus et en FLAC. Nous invitons la communauté à les tester sur d’autres lecteurs.',
    glossary: 'Glossaire',
    preview: 'La cassette Harbour Lights vue de face et de profil',
    skip: 'Aller au contenu',
  },
  es: {
    title: 'DotTape — Formato abierto para casetes digitales',
    definition: 'DotTape es un formato abierto para casetes digitales. Un archivo .tape conserva un álbum o una mixtape en dos caras de duración limitada, con las pausas y el cambio de cara.',
    status: 'El borrador actual es la v0.2. Studio ya exporta casetes en Opus y FLAC. Invitamos a la comunidad a probarlos en otros reproductores.',
    glossary: 'Glosario',
    preview: 'El casete Harbour Lights visto de frente y de perfil',
    skip: 'Saltar al contenido',
  },
} satisfies Record<Language, Record<'title' | 'definition' | 'status' | 'glossary' | 'preview' | 'skip', string>>;
