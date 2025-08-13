import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import apiRouter from './routes/api.js'

const app = express()

app.use(helmet({ contentSecurityPolicy: false }))
app.use(cors({ origin: true }))
app.use(express.json())
app.use(morgan('dev'))

const limiter = rateLimit({ windowMs: 60_000, max: 60 })
app.use('/api', limiter)
app.use('/api', apiRouter)

const PORT = process.env.PORT || 8080
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})