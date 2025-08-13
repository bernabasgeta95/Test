import { Router } from 'express'
import { parseHandler, downloadHandler, healthHandler } from '../controllers/handlers.js'
import upload from '../middleware/upload.js'
import { youtubeToAudioHandler, videoToAudioUploadHandler, audioToAudioUploadHandler } from '../controllers/convert.js'
import { sseProgressHandler } from '../services/progress.js'

const router = Router()

router.get('/health', healthHandler)
router.get('/progress/:id', sseProgressHandler)
router.get('/parse', parseHandler)
router.get('/download', downloadHandler)

router.get('/convert/youtube-audio', youtubeToAudioHandler)
router.post('/convert/video-to-audio', upload.single('file'), videoToAudioUploadHandler)
router.post('/convert/audio-to-audio', upload.single('file'), audioToAudioUploadHandler)

export default router