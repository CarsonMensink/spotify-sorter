export function tokenizeName(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[\s\-&/]+/)
    .filter((word) => word.length > 2);
}
