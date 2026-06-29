/** Greek-style number formatting (comma decimal separator). Pure, no deps. */

export function fmtEur(n: number): string {
  return `${n.toFixed(2).replace(".", ",")}€`;
}

export function fmtKwhPrice(n: number): string {
  return n.toFixed(5).replace(".", ",");
}

export function fmtPct(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}
