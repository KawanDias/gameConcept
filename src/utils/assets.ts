export function resolvePublicAsset(path: string): string {
  const assetPath = path.replace(/^\/+/, '')
  return new URL(assetPath, document.baseURI).href
}
