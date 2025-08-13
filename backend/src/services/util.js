export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return undefined
  const units = ['B','KB','MB','GB','TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const val = bytes / Math.pow(1024, i)
  return `${val.toFixed(val >= 10 ? 0 : 1)} ${units[i]}`
}

export function sanitizeFilename(name) {
  return String(name).replace(/[\x00-\x1f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()
}