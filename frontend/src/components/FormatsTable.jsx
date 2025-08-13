import React from 'react'
import { startDownload, subscribeProgress } from '../api/client.js'

export default function FormatsTable({ videoInfo, formats, loading }) {
  const [progress, setProgress] = React.useState(null)
  const [progressId, setProgressId] = React.useState('')

  function beginDownload(format) {
    if (!videoInfo) return
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setProgressId(id)
    setProgress({ stage: 'starting', percent: 0 })
    const unsubscribe = subscribeProgress(id, (p) => {
      setProgress(p)
      if (p?.done || p?.error) unsubscribe()
    })
    startDownload({ url: videoInfo.url, itag: format.itag, filenameBase: videoInfo.suggestedFilenameBase, id })
  }

  if (loading) {
    return (
      <div className="mt-8 animate-pulse text-gray-400">Loading formats…</div>
    )
  }
  if (!videoInfo) return null

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4">
        {videoInfo.thumbnail && (
          <img src={videoInfo.thumbnail} alt={videoInfo.title} className="h-20 w-36 rounded object-cover border border-white/10" />
        )}
        <div>
          <h2 className="text-lg font-semibold">{videoInfo.title}</h2>
          <div className="text-sm text-gray-400">{videoInfo.uploader} • {videoInfo.durationText}</div>
        </div>
      </div>

      {progress && (
        <div className="mt-4">
          <div className="text-sm text-gray-300">{progress.stage || 'working'} {typeof progress.percent === 'number' ? `— ${progress.percent}%` : ''} {progress.error ? `— ${progress.error}` : ''}</div>
          <div className="h-2 w-full bg-gray-800 rounded mt-2">
            <div className="h-2 rounded bg-brand-600 transition-all" style={{ width: `${Math.max(0, Math.min(100, progress.percent || 0))}%` }} />
          </div>
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-gray-300">
            <tr>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Quality</th>
              <th className="py-2 pr-4">Container</th>
              <th className="py-2 pr-4">Size</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {formats.map((f) => (
              <tr key={f.itag} className="border-t border-white/10">
                <td className="py-2 pr-4">{f.type}</td>
                <td className="py-2 pr-4">{f.qualityLabel || f.audioQuality || '-'}</td>
                <td className="py-2 pr-4">{f.container}</td>
                <td className="py-2 pr-4">{f.approxFileSize || '—'}</td>
                <td className="py-2 pr-4 text-right">
                  <button
                    onClick={() => beginDownload(f)}
                    className="rounded-md bg-brand-600 hover:bg-brand-700 px-3 py-1.5"
                  >
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}