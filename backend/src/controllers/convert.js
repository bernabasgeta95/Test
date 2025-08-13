import fs from 'fs'
import fsp from 'fs/promises'
import path from 'path'
import ytdl from '@distube/ytdl-core'
import ffmpeg from '../services/ffmpeg.js'
import { sanitizeFilename } from '../services/util.js'
import { initProgress, updateProgress, completeProgress, errorProgress } from '../services/progress.js'

const DEFAULT_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9'
}

const FORMAT_PRESETS = {
  mp3: { container: 'mp3', codec: 'libmp3lame', mime: 'audio/mpeg', ext: 'mp3', audioBitrate: 192 },
  wav: { container: 'wav', codec: 'pcm_s16le', mime: 'audio/wav', ext: 'wav' },
  ogg: { container: 'ogg', codec: 'libopus', mime: 'audio/ogg', ext: 'ogg', audioBitrate: 160 },
  aac: { container: 'adts', codec: 'aac', mime: 'audio/aac', ext: 'aac', audioBitrate: 192 },
  flac: { container: 'flac', codec: 'flac', mime: 'audio/flac', ext: 'flac' }
}

function resolvePreset(fmt) {
  const key = String(fmt || '').toLowerCase()
  return FORMAT_PRESETS[key]
}

function setDownloadHeaders(res, filename, mime) {
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeRFC5987ValueChars(filename)}`)
  res.setHeader('Content-Type', mime || 'application/octet-stream')
}

function encodeRFC5987ValueChars(str) {
  return encodeURIComponent(str).replace(/['()]/g, escape).replace(/\*/g, '%2A')
}

export async function youtubeToAudioHandler(req, res) {
  const id = req.query.id
  try {
    const { url, format, name } = req.query
    const preset = resolvePreset(format)
    if (!url || !preset) { if (id) errorProgress(id, 'Invalid input'); res.status(400).send('Missing url or invalid format'); return }

    const isValid = ytdl.validateURL(url)
    if (!isValid) { if (id) errorProgress(id, 'Invalid URL'); res.status(400).send('Invalid YouTube URL'); return }

    if (id) initProgress(id, { stage: 'downloading', percent: 0 })

    const info = await ytdl.getInfo(url, { requestOptions: { headers: DEFAULT_HEADERS } })
    const base = sanitizeFilename(name || info.videoDetails.title || 'audio')
    const filename = `${base}.${preset.ext}`
    setDownloadHeaders(res, filename, preset.mime)

    const input = ytdl.downloadFromInfo(info, { quality: 'highestaudio', requestOptions: { headers: DEFAULT_HEADERS } })
    input.on('progress', (_chunk, downloaded, total) => {
      if (id && total) updateProgress(id, { stage: 'downloading', percent: Math.floor((downloaded / total) * 80) })
    })

    const command = ffmpeg(input)
      .audioCodec(preset.codec)
      .format(preset.container)
      .on('progress', (p) => { if (id && p.percent) updateProgress(id, { stage: 'encoding', percent: 80 + Math.floor(p.percent / 5) }) })
      .on('end', () => { if (id) completeProgress(id) })
      .on('error', (err) => {
        console.error('ffmpeg error', err)
        if (id) errorProgress(id, 'Conversion error')
        if (!res.headersSent) res.status(500).end('Conversion error')
        else res.end()
      })

    command.pipe(res, { end: true })

  } catch (err) {
    console.error('youtubeToAudioHandler', err)
    if (id) errorProgress(id, err?.message || 'Failed to convert')
    if (!res.headersSent) res.status(500).send(err?.message || 'Failed to convert')
  }
}

export async function videoToAudioUploadHandler(req, res) {
  const id = req.query.id || req.body?.id
  const file = req.file
  const { format, name } = req.body || {}
  const preset = resolvePreset(format)
  if (!file || !preset) { if (id) errorProgress(id, 'Invalid input'); res.status(400).send('Missing file or invalid format'); return }

  if (id) initProgress(id, { stage: 'encoding', percent: 0 })

  const base = sanitizeFilename(name || path.parse(file.originalname).name || 'audio')
  const filename = `${base}.${preset.ext}`
  setDownloadHeaders(res, filename, preset.mime)

  const command = ffmpeg(file.path)
    .audioCodec(preset.codec)
    .format(preset.container)
    .on('progress', (p) => { if (id && p.percent) updateProgress(id, { stage: 'encoding', percent: Math.floor(p.percent) }) })
    .on('end', async () => { try { await fsp.unlink(file.path) } catch {}; if (id) completeProgress(id) })
    .on('error', async (err) => {
      console.error('ffmpeg error', err)
      try { await fsp.unlink(file.path) } catch {}
      if (id) errorProgress(id, 'Conversion error')
      if (!res.headersSent) res.status(500).end('Conversion error')
      else res.end()
    })

  if (preset.audioBitrate) command.audioBitrate(preset.audioBitrate)
  command.pipe(res, { end: true })
}

export async function audioToAudioUploadHandler(req, res) {
  const id = req.query.id || req.body?.id
  const file = req.file
  const { format, name } = req.body || {}
  const preset = resolvePreset(format)
  if (!file || !preset) { if (id) errorProgress(id, 'Invalid input'); res.status(400).send('Missing file or invalid format'); return }

  if (id) initProgress(id, { stage: 'encoding', percent: 0 })

  const base = sanitizeFilename(name || path.parse(file.originalname).name || 'audio')
  const filename = `${base}.${preset.ext}`
  setDownloadHeaders(res, filename, preset.mime)

  const command = ffmpeg(file.path)
    .audioCodec(preset.codec)
    .format(preset.container)
    .on('progress', (p) => { if (id && p.percent) updateProgress(id, { stage: 'encoding', percent: Math.floor(p.percent) }) })
    .on('end', async () => { try { await fsp.unlink(file.path) } catch {}; if (id) completeProgress(id) })
    .on('error', async (err) => {
      console.error('ffmpeg error', err)
      try { await fsp.unlink(file.path) } catch {}
      if (id) errorProgress(id, 'Conversion error')
      if (!res.headersSent) res.status(500).end('Conversion error')
      else res.end()
    })

  if (preset.audioBitrate) command.audioBitrate(preset.audioBitrate)
  command.pipe(res, { end: true })
}