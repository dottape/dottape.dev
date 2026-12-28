// The standalone editor only needs static hosting. Enable the account UI at build time.
export const cloud = import.meta.env.PUBLIC_STUDIO_CLOUD === '1';
