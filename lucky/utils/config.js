export const mainUrl =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_MAIN_URL) ||
  'http://8.140.58.52:3000';
