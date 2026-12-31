// Restore the original video from repository parts before serving or validating.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const root = path.resolve(__dirname, '..')
const parts = ['00','01','02'].map(id => fs.readFileSync(path.join(root, 'media-source', 'line.part'+id)))
const video = Buffer.concat(parts)
const entry = require('../release-manifest.json').files['media/line.mp4']
if (crypto.createHash('sha256').update(video).digest('hex') !== entry.sha256) throw Error('line.mp4 integrity failure')
fs.writeFileSync(path.join(root,'public/media/line.mp4'),video)
