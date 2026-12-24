export const TIMEZONE_OPC = "Europe/Paris";

export function dateIsoParis(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("fr-CA", {
    timeZone: TIMEZONE_OPC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function formatHorlogeParis(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIMEZONE_OPC,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

/**
 * Retourne la date ISO (Europe/Paris) du jeudi le plus pertinent :
 * - si on est jeudi : aujourd'hui
 * - sinon : le prochain jeudi
 */
export function prochainJeudiIsoParis(date: Date = new Date()): string {
  const iso = dateIsoParis(date);
  const [y, m, d] = iso.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  const jourSemaine = utcDate.getUTCDay(); // 0=dim, 4=jeu
  const delta = (4 - jourSemaine + 7) % 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + delta);
  return utcDate.toISOString().slice(0, 10);
}
