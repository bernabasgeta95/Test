import React from 'react'
import { uploadVideoToAudio, uploadAudioToAudio, subscribeProgress } from '../api/client.js'

const formats = ['mp3','wav','ogg','aac','flac']

export default function AudioConvert() {
  const [file, setFile] = React.useState(null)
  const [format, setFormat] = React.useState('mp3')
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState('')
  const [mode, setMode] = React.useState('audio') // 'audio' or 'video'
  const [progress, setProgress] = React.useState(null)

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (!file) { setError('Choose a file first'); return }
    try {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      setProgress({ stage: 'starting', percent: 0 })
      const unsubscribe = subscribeProgress(id, (p) => {
        setProgress(p)
        if (p?.done || p?.error) unsubscribe()
      })
      const fn = mode === 'video' ? uploadVideoToAudio : uploadAudioToAudio
      const res = await fn({ file, format, name, id })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${name || (file.name?.split('.')?.[0] || 'audio')}.${format}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err?.message || 'Conversion failed')
    }
  }

  return (
    <section className="container-narrow py-8">
      <h1 className="text-2xl font-semibold">Audio Conversion</h1>
      <p className="text-gray-300 mt-1">Upload a file and convert it to your preferred format.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        <div className="flex gap-2 items-center">
          <select className="rounded-md bg-gray-900 border border-white/10 px-3 py-3" value={mode} onChange={e => setMode(e.target.value)}>
            <option value="audio">Audio → Audio</option>
            <option value="video">Video → Audio</option>
          </select>
          <input
            type="file"
            accept={mode === 'audio' ? 'audio/*' : 'video/*'}
            onChange={e => setFile(e.target.files?.[0] || null)}
            className="flex-1 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <select className="rounded-md bg-gray-900 border border-white/10 px-3 py-3" value={format} onChange={e => setFormat(e.target.value)}>
            {formats.map(f => <option key={f} value={f}>{f.toUpperCase()}</option>)}
          </select>
          <input
            type="text"
            placeholder="Optional filename"
            className="flex-1 rounded-md bg-gray-900 border border-white/10 px-4 py-3 outline-none focus:border-brand-600"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          <button type="submit" className="rounded-md bg-brand-600 hover:bg-brand-700 px-4 py-3 font-medium">Convert</button>
        </div>
        {error && <div className="text-red-300 text-sm">{error}</div>}
        {progress && (
          <div className="mt-2">
            <div className="text-sm text-gray-300">{progress.stage} {typeof progress.percent === 'number' ? `— ${progress.percent}%` : ''} {progress.error ? `— ${progress.error}` : ''}</div>
            <div className="h-2 w-full bg-gray-800 rounded mt-2">
              <div className="h-2 rounded bg-brand-600 transition-all" style={{ width: `${Math.max(0, Math.min(100, progress.percent || 0))}%` }} />
            </div>
          </div>
        )}
      </form>
    </section>
  )
}