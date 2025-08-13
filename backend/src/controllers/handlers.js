import ytdl from '@distube/ytdl-core'
import { formatBytes, sanitizeFilename } from '../services/util.js'
import ffmpeg from '../services/ffmpeg.js'
import fs from 'fs'
import fsp from 'fs/promises'
import os from 'os'
import path from 'path'
import { initProgress, updateProgress, completeProgress, errorProgress } from '../services/progress.js'

const DEFAULT_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9'
}

function normalizeYouTubeUrl(input) {
  try {
    const id = ytdl.getURLVideoID(input)
    if (id) return `https://www.youtube.com/watch?v=${id}`
  } catch {}
  return input
}

export async function healthHandler(_req, res) {
  res.json({ ok: true })
}

export async function parseHandler(req, res) {
  try {
    const { url } = req.query
    if (!url || typeof url !== 'string') {
      res.status(400).send('Missing url query parameter')
      return
    }

    const normalized = normalizeYouTubeUrl(url)
    const isValid = ytdl.validateURL(normalized)
    if (!isValid) {
      res.status(400).send('Only valid YouTube URLs are supported in this demo')
      return
    }

    let info
    try {
      info = await ytdl.getInfo(normalized, { requestOptions: { headers: DEFAULT_HEADERS } })
    } catch (e1) {
      // simple retry without headers as fallback
      info = await ytdl.getInfo(normalized)
    }

    const details = info.videoDetails

    const formats = info.formats
      .filter(f => (f.hasAudio || f.hasVideo))
      .map(f => ({
        itag: f.itag,
        container: f.container,
        qualityLabel: f.qualityLabel,
        audioQuality: f.audioQuality,
        hasAudio: f.hasAudio,
        hasVideo: f.hasVideo,
        bitrate: f.bitrate,
        mimeType: f.mimeType,
        type: f.hasVideo && f.hasAudio ? 'video+audio' : (f.hasVideo ? 'video' : 'audio'),
        approxFileSize: f.contentLength ? formatBytes(Number(f.contentLength)) : undefined,
      }))
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))

    res.json({
      info: {
        url: normalized,
        title: details.title,
        durationSeconds: Number(details.lengthSeconds || 0),
        durationText: secondsToHms(Number(details.lengthSeconds || 0)),
        thumbnail: details.thumbnails?.[details.thumbnails.length - 1]?.url,
        uploader: details.author?.name,
        suggestedFilenameBase: sanitizeFilename(details.title).slice(0, 80)
      },
      formats
    })
  } catch (err) {
    console.error('parse error', err)
    res.status(500).send(err?.message || 'Failed to parse URL')
  }
}

function streamToFile(readable, targetPath, onProgress) {
  return new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(targetPath)
    let downloaded = 0
    readable.on('progress', (_chunk, dl, total) => {
      downloaded = dl
      if (onProgress) onProgress({ downloaded, total })
    })
    readable.on('error', reject)
    writer.on('error', reject)
    writer.on('finish', resolve)
    readable.pipe(writer)
  })
}

export async function downloadHandler(req, res) {
  const id = req.query.id
  try {
    const { url, itag, name } = req.query
    if (!url || !itag) {
      res.status(400).send('Missing url or itag')
      return
    }

    if (id) initProgress(id, { stage: 'starting', percent: 0 })

    const normalized = normalizeYouTubeUrl(url)
    if (!ytdl.validateURL(normalized)) {
      if (id) errorProgress(id, 'Invalid YouTube URL')
      res.status(400).send('Invalid YouTube URL')
      return
    }

    const info = await ytdl.getInfo(normalized, { requestOptions: { headers: DEFAULT_HEADERS } })
    const chosen = info.formats.find(f => String(f.itag) === String(itag))
    if (!chosen) {
      if (id) errorProgress(id, 'Format not found')
      res.status(400).send('Format not found')
      return
    }

    const safeBase = sanitizeFilename((name || info.videoDetails.title || 'video').toString()).slice(0, 80)

    // If the selected format has no audio but has video, download both tracks to temp files and mux
    if (chosen.hasVideo && !chosen.hasAudio) {
      const tempDir = os.tmpdir()
      const videoPath = path.join(tempDir, `${Date.now()}-video.${chosen.container || 'mp4'}`)
      const bestAudio = info.formats
        .filter(f => f.hasAudio && !f.hasVideo)
        .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0]
      if (!bestAudio) {
        if (id) errorProgress(id, 'No audio format available')
        res.status(400).send('No audio format available')
        return
      }
      const audioPath = path.join(tempDir, `${Date.now()}-audio.${bestAudio.container || 'm4a'}`)

      let vTotal = 0, vDownloaded = 0, aTotal = 0, aDownloaded = 0
      const report = () => {
        if (!id) return
        const total = (vTotal || 0) + (aTotal || 0)
        const done = (vDownloaded || 0) + (aDownloaded || 0)
        if (total > 0) {
          const percent = Math.min(89, Math.floor((done / total) * 89))
          updateProgress(id, { stage: 'downloading', percent })
        }
      }

      const videoReadable = ytdl.downloadFromInfo(info, { quality: itag, requestOptions: { headers: DEFAULT_HEADERS } })
      const audioReadable = ytdl.downloadFromInfo(info, { quality: bestAudio.itag, requestOptions: { headers: DEFAULT_HEADERS } })

      const vPromise = streamToFile(videoReadable, videoPath, ({ downloaded, total }) => { vDownloaded = downloaded; vTotal = total; report() })
      const aPromise = streamToFile(audioReadable, audioPath, ({ downloaded, total }) => { aDownloaded = downloaded; aTotal = total; report() })

      await Promise.all([vPromise, aPromise])

      const filename = `${safeBase}.mkv`
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeRFC5987ValueChars(filename)}`)
      res.setHeader('Content-Type', 'video/x-matroska')

      const command = ffmpeg()
        .input(videoPath)
        .input(audioPath)
        .outputOptions([
          '-c:v copy',
          '-c:a aac',
          '-b:a 192k',
          '-shortest'
        ])
        .format('matroska')
        .on('progress', (p) => {
          if (id && typeof p.percent === 'number') {
            const percent = 90 + Math.min(10, Math.floor(p.percent / 10))
            updateProgress(id, { stage: 'muxing', percent })
          }
        })
        .on('end', async () => {
          try { await fsp.unlink(videoPath) } catch {}
          try { await fsp.unlink(audioPath) } catch {}
          if (id) completeProgress(id)
        })
        .on('error', async (e) => {
          console.error('mux error', e)
          try { await fsp.unlink(videoPath) } catch {}
          try { await fsp.unlink(audioPath) } catch {}
          if (id) errorProgress(id, 'Failed to mux audio')
          if (!res.headersSent) res.status(500).end('Failed to mux audio')
          else res.end()
        })

      command.pipe(res, { end: true })
      return
    }

    // Otherwise stream the chosen format directly (covers video+audio or audio-only)
    const container = chosen.container || (chosen.hasVideo ? 'mp4' : 'mp3')
    const filename = `${safeBase}.${container}`
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeRFC5987ValueChars(filename)}`)
    res.setHeader('Content-Type', chosen.mimeType || 'application/octet-stream')

    const stream = ytdl.downloadFromInfo(info, { quality: itag, requestOptions: { headers: DEFAULT_HEADERS } })
    stream.on('progress', (_chunk, downloaded, total) => {
      if (id && total) {
        const percent = Math.min(100, Math.floor((downloaded / total) * 100))
        updateProgress(id, { stage: 'downloading', percent })
      }
    })
    stream.on('end', () => { if (id) completeProgress(id) })
    stream.on('error', (e) => {
      console.error('stream error', e)
      if (id) errorProgress(id, 'Download error')
      if (!res.headersSent) {
        res.status(500).end('Download error')
      } else {
        res.end()
      }
    })
    stream.pipe(res)
  } catch (err) {
    console.error(err)
    if (id) errorProgress(id, 'Failed to start download')
    if (!res.headersSent) res.status(500).send('Failed to start download')
  }
}

function secondsToHms(sec) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`
  return `${m}:${String(r).padStart(2,'0')}`
}

function encodeRFC5987ValueChars(str) {
  return encodeURIComponent(str)
    .replace(/['()]/g, escape)
    .replace(/\*/g, '%2A')
}