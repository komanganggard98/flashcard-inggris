import { useState } from 'react'

export default function BulkAdd({ cards, save, disabled }) {
  const [text, setText] = useState('')
  const known = new Set(cards.map((c) => c.word.toLowerCase()))
  const fresh = []
  const bad = []
  let skipped = 0

  text.split('\n').forEach((line, n) => {
    if (!line.trim()) return
    const parts = line.split(line.includes('\t') ? '\t' : '|').map((p) => p.trim())
    const [word, meaning, example = '', translation = ''] = parts
    if (!word || !meaning || parts.length > 4) return bad.push(n + 1)
    if (known.has(word.toLowerCase())) return skipped++
    known.add(word.toLowerCase())
    fresh.push({ word, meaning, example, translation })
  })

  const add = async () => {
    const ok = await save([...fresh.map((c) => ({ ...c, id: crypto.randomUUID() })), ...cards])
    if (ok) setText('')
  }

  return (
    <details>
      <summary>Tambah banyak kartu sekaligus</summary>
      <p>Satu kartu per baris: <code>kata | arti | contoh | terjemahan</code>. Bisa juga tempel 4 kolom dari spreadsheet.</p>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="achieve | mencapai | I want to achieve my goals. | Saya ingin mencapai tujuan saya." style={{width:"100%"}}/>
      <p role="status">
        {fresh.length} kartu siap ditambahkan
        {skipped > 0 && `, ${skipped} duplikat dilewati`}
        {bad.length > 0 && `. Perbaiki baris: ${bad.join(', ')}`}
      </p>
      <button type="button" className="active" disabled={disabled || !fresh.length || bad.length > 0} onClick={add}>
        Tambah {fresh.length} kartu
      </button>
    </details>
  )
}
