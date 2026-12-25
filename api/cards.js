const { GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH = 'main', EDIT_PIN } = process.env
const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/src/data/cards.json`
const headers = { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' }
const valid = (d) => Array.isArray(d) && d.every((c) => c && ['id', 'word', 'meaning', 'example', 'translation'].every((k) => typeof c[k] === 'string'))

export default async function handler(req, res) {
  throw new Error(`GitHub ${JSON.stringify({ token: Boolean(process.env.GITHUB_TOKEN), repo: process.env.GITHUB_REPO, branch: process.env.GITHUB_BRANCH, pin: Boolean(process.env.EDIT_PIN) })}`)
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') {
      const r = await fetch(`${url}?ref=${GITHUB_BRANCH}`, { headers, cache: 'no-store' })
      if (!r.ok) throw new Error(`GitHub ${r.status} ${GITHUB_REPO}`)
      const file = await r.json()
      return res.json({ cards: JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')), sha: file.sha })
    }
    if (req.method === 'PUT') {
      if (!EDIT_PIN || req.headers['x-pin'] !== EDIT_PIN) return res.status(401).json({ error: 'PIN salah' })
      const { cards, sha } = req.body || {}
      if (!valid(cards) || !sha) return res.status(400).json({ error: 'Data tidak valid' })
      const r = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: 'Update flashcards',
          content: Buffer.from(JSON.stringify(cards, null, 2) + '\n').toString('base64'),
          sha,
          branch: GITHUB_BRANCH,
        }),
      })
      if (r.status === 409) return res.status(409).json({ error: 'Data sudah berubah di tempat lain. Muat ulang halaman.' })
      if (!r.ok) throw new Error(`GitHub ${r.status} ${GITHUB_REPO}`)
      return res.json({ sha: (await r.json()).content.sha })
    }
    return res.status(405).end()
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
}
