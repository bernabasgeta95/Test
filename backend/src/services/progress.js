import { EventEmitter } from 'events'

const idToEmitter = new Map()
const idToState = new Map()

function getEmitter(id) {
  let em = idToEmitter.get(id)
  if (!em) {
    em = new EventEmitter()
    em.setMaxListeners(100)
    idToEmitter.set(id, em)
  }
  return em
}

export function initProgress(id, initial = {}) {
  if (!id) return
  const state = { stage: 'starting', percent: 0, ...initial, ts: Date.now(), done: false }
  idToState.set(id, state)
  getEmitter(id).emit('update', state)
}

export function updateProgress(id, partial) {
  if (!id) return
  const prev = idToState.get(id) || { stage: 'starting', percent: 0 }
  const next = { ...prev, ...partial, ts: Date.now() }
  idToState.set(id, next)
  getEmitter(id).emit('update', next)
}

export function completeProgress(id) {
  if (!id) return
  const prev = idToState.get(id) || {}
  const next = { ...prev, done: true, percent: 100, ts: Date.now(), stage: prev.stage || 'done' }
  idToState.set(id, next)
  getEmitter(id).emit('update', next)
  // Delay cleanup a bit to allow client to receive last event
  setTimeout(() => cleanup(id), 30_000)
}

export function errorProgress(id, message) {
  if (!id) return
  const prev = idToState.get(id) || {}
  const next = { ...prev, error: message || 'error', ts: Date.now(), done: true }
  idToState.set(id, next)
  getEmitter(id).emit('update', next)
  setTimeout(() => cleanup(id), 30_000)
}

export function sseProgressHandler(req, res) {
  const { id } = req.params
  if (!id) { res.status(400).end('Missing id'); return }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  })
  res.write('\n')

  const em = getEmitter(id)
  const onUpdate = (state) => {
    res.write(`data: ${JSON.stringify(state)}\n\n`)
  }
  em.on('update', onUpdate)

  const existing = idToState.get(id)
  if (existing) onUpdate(existing)

  req.on('close', () => {
    em.off('update', onUpdate)
  })
}

function cleanup(id) {
  idToEmitter.delete(id)
  idToState.delete(id)
}