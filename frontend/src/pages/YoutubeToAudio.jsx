import React from 'react'
import { startYoutubeToAudio, subscribeProgress } from '../api/client.js'

const formats = ['mp3','wav','ogg','aac','flac']

export default function YoutubeToAudio() {
  const [url, setUrl] = React.useState('')
  const [format, setFormat] = React.useState('mp3')
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState('')
  const [progress, setProgress] = React.useState(null)

  function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (!url.trim()) { setError('Enter a YouTube URL'); return }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setProgress({ stage: 'starting', percent: 0 })
    const unsubscribe = subscribeProgress(id, (p) => {
      setProgress(p)
      if (p?.done || p?.error) unsubscribe()
    })
    startYoutubeToAudio({ url, format, name, id })
  }

  return (
    <section className="container-narrow py-8">
      <h1 className="text-2xl font-semibold">YouTube → Audio</h1>
      <p className="text-gray-300 mt-1">Paste a YouTube link and choose the audio output format.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        <input
          type="url"
          inputMode="url"
          placeholder="YouTube URL"
          className="w-full rounded-md bg-gray-900 border border-white/10 px-4 py-3 outline-none focus:border-brand-600"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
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