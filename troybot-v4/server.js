'use strict';

const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');
const path      = require('path');
const multer    = require('multer');
require('dotenv').config();

const app  = express();
const PORT = process.env.PORT || 3000;

const SUPABASE_URL  = process.env.SUPABASE_URL  || 'https://dvoiufjnuaafuhuslwju.supabase.co';
const SUPABASE_KEY  = process.env.SUPABASE_KEY  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2b2l1ZmpudWFhZnVodXNsd2p1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzODU1MTEsImV4cCI6MjA4ODk2MTUxMX0.snpv15kXMLbaFubsKhQD1qIxYvj8kUOM5B8uvajuQI8';
const STORAGE_BUCKET = 'music';

/* ── Multer memory storage (files go to Supabase, not disk) ── */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max per file
  fileFilter: function(req, file, cb) {
    if (file.mimetype.startsWith('audio/') || /\.(mp3|flac|wav|m4a|ogg|aac|wma|opus)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files allowed'));
    }
  }
});

/* ── Security ── */
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc:   ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:    ["'self'", "https://fonts.gstatic.com"],
      scriptSrc:  ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", "https:", "blob:"],
      mediaSrc:   ["'self'", "https:", "blob:"],
      imgSrc:     ["'self'", "data:", "https:"],
      frameSrc:   ["'none'"],
    },
  },
}));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/', rateLimit({ windowMs: 60000, max: 100 }));

/* ── Message log ── */
const messageLog = [];
function addToLog(source, content, type = 'info') {
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2,6),
    source, content, type,
    timestamp: new Date().toISOString(),
  };
  messageLog.unshift(entry);
  if (messageLog.length > 100) messageLog.length = 100;
  return entry;
}

function fmtDuration(ms) {
  if (!ms || isNaN(ms)) return '';
  const s = Math.floor(ms/1000);
  return Math.floor(s/60)+':'+(s%60<10?'0':'')+(s%60);
}

/* ════════════════════════════════════════════════════
   SUPABASE HELPERS
   ════════════════════════════════════════════════════ */
function sbHeaders(extra) {
  return Object.assign({
    'apikey':        SUPABASE_KEY,
    'Authorization': 'Bearer ' + SUPABASE_KEY,
    'Content-Type':  'application/json',
  }, extra || {});
}

async function sbFetch(url, opts) {
  const ctrl  = new AbortController();
  const timer = setTimeout(function() { ctrl.abort(); }, 20000);
  try {
    const r = await fetch(url, Object.assign({ signal: ctrl.signal }, opts));
    clearTimeout(timer);
    return r;
  } catch(e) { clearTimeout(timer); throw e; }
}

/* Upload file buffer to Supabase Storage */
async function uploadToStorage(filename, buffer, mimetype) {
  const url = SUPABASE_URL + '/storage/v1/object/' + STORAGE_BUCKET + '/' + encodeURIComponent(filename);
  const res = await sbFetch(url, {
    method:  'POST',
    headers: {
      'apikey':         SUPABASE_KEY,
      'Authorization':  'Bearer ' + SUPABASE_KEY,
      'Content-Type':   mimetype,
      'Cache-Control':  '3600',
      'x-upsert':       'true',
    },
    body: buffer,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error('Storage upload failed: ' + res.status + ' ' + err.slice(0,100));
  }
  return SUPABASE_URL + '/storage/v1/object/public/' + STORAGE_BUCKET + '/' + encodeURIComponent(filename);
}

/* Insert song metadata into songs table */
async function insertSong(song) {
  const res = await sbFetch(SUPABASE_URL + '/rest/v1/songs', {
    method:  'POST',
    headers: sbHeaders({ 'Prefer': 'return=representation' }),
    body:    JSON.stringify(song),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error('DB insert failed: ' + res.status + ' ' + err.slice(0,100));
  }
  return await res.json();
}

/* Get all songs */
async function getAllSongs() {
  const res = await sbFetch(SUPABASE_URL + '/rest/v1/songs?select=*&order=title.asc', {
    headers: sbHeaders(),
  });
  if (!res.ok) throw new Error('DB fetch failed: ' + res.status);
  return await res.json();
}

/* Search songs by query */
async function searchSongs(query) {
  const q   = query.toLowerCase();
  const res = await sbFetch(
    SUPABASE_URL + '/rest/v1/songs?select=*&or=(title.ilike.*' + encodeURIComponent(q) + '*,artist.ilike.*' + encodeURIComponent(q) + '*)&order=title.asc',
    { headers: sbHeaders() }
  );
  if (!res.ok) throw new Error('DB search failed: ' + res.status);
  return await res.json();
}

/* Delete song by id */
async function deleteSong(id) {
  const res = await sbFetch(SUPABASE_URL + '/rest/v1/songs?id=eq.' + id, {
    method:  'DELETE',
    headers: sbHeaders(),
  });
  if (!res.ok) throw new Error('DB delete failed: ' + res.status);
}

/* ════════════════════════════════════════════════════
   API ROUTES
   ════════════════════════════════════════════════════ */
app.get('/api/status', function(req, res) {
  res.json({ online: true, uptime: process.uptime(), messageCount: messageLog.length });
});

app.get('/api/messages', function(req, res) {
  const limit = Math.min(parseInt(req.query.limit)||20, 50);
  res.json({ messages: messageLog.slice(0, limit) });
});

/* ── Upload songs to Supabase ── */
app.post('/api/upload', upload.array('songs', 50), async function(req, res) {
  const files = req.files;
  if (!files || !files.length) return res.status(400).json({ error: 'No files received.' });

  const results = [];
  const errors  = [];

  for (const file of files) {
    try {
      const clean    = file.originalname.replace(/\.[^.]+$/, '').trim();
      const parts    = clean.split(/\s*-\s*/);
      const artist   = parts.length > 1 ? parts[0].trim()                    : 'Unknown';
      const title    = parts.length > 1 ? parts.slice(1).join(' - ').trim()  : clean;
      const filename = Date.now() + '_' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');

      console.log('[Upload] ' + title + ' by ' + artist);

      const fileUrl = await uploadToStorage(filename, file.buffer, file.mimetype);
      const record  = await insertSong({ title, artist, filename, file_url: fileUrl, file_size: file.size });

      results.push({ title, artist, file_url: fileUrl });
      console.log('[Upload] ✓ ' + title);
    } catch(err) {
      console.error('[Upload] ✗ ' + file.originalname + ':', err.message);
      errors.push(file.originalname + ': ' + err.message);
    }
  }

  res.json({ uploaded: results.length, errors, results });
});

/* ── Get all songs from library ── */
app.get('/api/library', async function(req, res) {
  try {
    const songs = await getAllSongs();
    res.json({ songs });
  } catch(err) {
    console.error('[Library]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ── Search library ── */
app.get('/api/library/search', async function(req, res) {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ songs: [] });
  try {
    const songs = await searchSongs(q);
    res.json({ songs });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── Delete song from library ── */
app.delete('/api/library/:id', async function(req, res) {
  try {
    await deleteSong(req.params.id);
    res.json({ ok: true });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── Lyrics proxy ── */
app.get('/api/lyrics', async function(req, res) {
  const { artist, title } = req.query;
  if (!artist || !title) return res.status(400).json({ error: 'Missing artist or title' });
  try {
    const url = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title);
    const r   = await sbFetch(url, {});
    const d   = await r.json();
    res.json({ lyrics: d.lyrics || null });
  } catch(e) {
    res.json({ lyrics: null });
  }
});

/* ── Chat commands ── */
app.post('/api/command', async function(req, res) {
  const { command } = req.body || {};
  if (!command) return res.status(400).json({ error: 'Missing command.' });

  const trimmed   = command.trim().slice(0, 300);
  const userEntry = addToLog('web', trimmed, 'command');
  const cmd       = trimmed.toLowerCase();

  if (cmd === '.delete') {
    messageLog.length = 0;
    return res.json({ userEntry, botEntry: addToLog('troy-bot', 'Chat cleared!', 'response'), cleared: true });
  }

  const c = cmd;
  if (c.startsWith('/help'))
    return res.json({ userEntry, botEntry: addToLog('troy-bot', 'Commands: /help /ping /status | Music: .song [name] | Upload: click ⬆ button | .delete', 'response') });
  if (c.startsWith('/ping'))
    return res.json({ userEntry, botEntry: addToLog('troy-bot', 'Pong! Troy Bot is live.', 'response') });
  if (c.startsWith('/status'))
    return res.json({ userEntry, botEntry: addToLog('troy-bot', 'Uptime: ' + Math.floor(process.uptime()) + 's | Messages: ' + messageLog.length, 'response') });

  return res.json({ userEntry, botEntry: addToLog('troy-bot', 'Try .song [name] to play music, or click ⬆ to upload songs!', 'response') });
});

app.get('*', function(req, res) {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, function() {
  console.log('Troy Bot running on port ' + PORT);
  console.log('Supabase: ' + SUPABASE_URL);
});
