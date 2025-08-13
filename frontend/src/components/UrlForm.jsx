import React from 'react'
import { parseUrl } from '../api/client.js'

export default function UrlForm({ onStart, onError, onResult }) {
  const [url, setUrl] = React.useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) {
      onError('Please enter a valid URL')
      return
    }
    try {
      onStart()
      const data = await parseUrl(trimmed)
      onResult(data)
    } catch (err) {
      onError(err?.message || 'Failed to parse URL')
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6">
      <div className="flex gap-2">
        <input
          type="url"
          inputMode="url"
          placeholder="Paste video URL (e.g., YouTube)"
          className="flex-1 rounded-md bg-gray-900 border border-white/10 px-4 py-3 outline-none focus:border-brand-600"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" className="rounded-md bg-brand-600 hover:bg-brand-700 px-4 py-3 font-medium">
          Fetch
        </button>
      </div>
    </form>
  )
}