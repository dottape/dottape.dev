// The demo registry cannot discover arbitrary origins or new releases from a node.
export const nodes = [
  { id: 'dottape', origin: 'https://tapes.dottape.dev' },
  { id: 'unstream', origin: 'https://tapes.unstream.app' },
];

// The pilot checks play eligibility against one existing replica grant. It says
// nothing about the download source. All approved players share that eligibility.
export const playGrant = 'unstream';
// Each approved web client has its own origin and stable counter. Preserve the
// existing web counter for historical buckets. Never accept a client-supplied ID.
export const players = [
  { id: 'unstream-web', name: 'Unstream Web', origin: 'https://unstream.app', counter: 'unstream' },
];

export const demos = [
  {
    title: 'Harbour Lights', profile: 'self-contained', bytes: 34543,
    archive: '25b385ed5b82244731740a05253db0f1c62f40dfc8cfceaaecd5493a2cef885b',
    edition: 'de553fd19ade4f89d593ad7f5540f0df98803fccdd47533467686b2c60bcb73d',
  },
  {
    title: 'Harbour Lights', profile: 'illustrated', bytes: 271154,
    archive: '9ba35f94046fbe17b1a7fd895fef21d00230425ec88ea16e215b316463c0eaf4',
    edition: '534f5bfa01fb7edb5af1d464c21fae9ad6681684aa2f97d7328c2f6eea2c6ea4',
  },
  {
    // The pinned Unstream demo score arranges 40 samples per movement on both sides.
    title: 'On the way home', profile: 'illustrated', bytes: 2791155, segmentsPerTrack: 40,
    archive: 'b3e99ddd02e0ad0f36ccd891ab975b82083e20c3379d0ef3f5e09b9ccbd493b7',
    edition: '2b2db448359640b91988306dff784cd6df1ec218975a7c022a5de1d5d4e7027a',
  },
];
