/**
 * Converts a 2-letter ISO 3166-1 alpha-2 country code (e.g., "ET", "IT", "JP")
 * into its regional indicator flag emoji without external image hosts.
 */
export function countryCodeToFlag(code: string): string {
  const clean = (code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return '🌍';
  const offset = 127397;
  return String.fromCodePoint(clean.charCodeAt(0) + offset, clean.charCodeAt(1) + offset);
}
