import multer from 'multer'
import os from 'os'
import path from 'path'

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[\x00-\x1f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()
      cb(null, `${Date.now()}-${safe}`)
    }
  }),
  limits: { fileSize: 200 * 1024 * 1024 } // 200MB
})

export default upload