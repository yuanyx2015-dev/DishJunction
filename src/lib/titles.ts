export function nextUntitled(titles: string[]): string {
  const used = new Set<number>();
  for (const title of titles) {
    const trimmed = title.trim();
    if (/^\d+$/.test(trimmed)) {
      used.add(Number(trimmed));
    }
  }
  let number = 1;
  while (used.has(number)) {
    number += 1;
  }
  return String(number);
}

export function compareTitles(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}
