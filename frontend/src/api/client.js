export async function parseUrl(url) {
  const res = await fetch(`/api/parse?url=${encodeURIComponent(url)}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export function startDownload({ url, itag, filenameBase, id }) {
  const dlUrl = `/api/download?url=${encodeURIComponent(url)}&itag=${encodeURIComponent(itag)}&name=${encodeURIComponent(filenameBase || 'video')}${id ? `&id=${encodeURIComponent(id)}` : ''}`
  window.location.href = dlUrl
}

export function startYoutubeToAudio({ url, format = 'mp3', name, id }) {
  const u = `/api/convert/youtube-audio?url=${encodeURIComponent(url)}&format=${encodeURIComponent(format)}${name ? `&name=${encodeURIComponent(name)}` : ''}${id ? `&id=${encodeURIComponent(id)}` : ''}`
  window.location.href = u
}

export async function uploadVideoToAudio({ file, format = 'mp3', name, id }) {
  const form = new FormData()
  form.append('file', file)
  form.append('format', format)
  if (name) form.append('name', name)
  if (id) form.append('id', id)
  const res = await fetch('/api/convert/video-to-audio', { method: 'POST', body: form })
  if (!res.ok) throw new Error(await res.text())
  return res
}

export async function uploadAudioToAudio({ file, format = 'mp3', name, id }) {
  const form = new FormData()
  form.append('file', file)
  form.append('format', format)
  if (name) form.append('name', name)
  if (id) form.append('id', id)
  const res = await fetch('/api/convert/audio-to-audio', { method: 'POST', body: form })
  if (!res.ok) throw new Error(await res.text())
  return res
}

export function subscribeProgress(id, onUpdate) {
  const ev = new EventSource(`/api/progress/${encodeURIComponent(id)}`)
  ev.onmessage = (e) => {
    try { const data = JSON.parse(e.data); onUpdate?.(data) } catch {}
  }
  return () => ev.close()
}