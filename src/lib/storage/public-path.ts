export function getPublicPath(storedPath: string): string {
  const relative = storedPath.replace(/^uploads\//, "");
  return `/api/uploads/${relative}`;
}
