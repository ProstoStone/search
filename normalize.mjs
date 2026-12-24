export const normalizePlain = value => String(value).toLocaleLowerCase().replace(/ё/g,'е')
  .replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}'\s]+/gu,' ').replace(/\s+/gu,' ').trim();
