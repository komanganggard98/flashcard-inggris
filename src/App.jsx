import { useState } from 'react'
import seed from './data/cards.json'

const KEY = 'flashcards-v1'
const EMPTY = { word: '', meaning: '', example: '', translation: '' }
const LABELS = { word: 'Kata / frasa', meaning: 'Arti', example: 'Contoh kalimat', translation: 'Terjemahan contoh' }
const valid = (d) => Array.isArray(d) && d.every((c) => c && c.id && Object.keys(EMPTY).every((k) => typeof c[k] === 'string'))

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (valid(d)) return d
  } catch {}
  return seed
}

export default function App() {
  const [cards, setCards] = useState(load)
  const [tab, setTab] = useState('belajar')
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [query, setQuery] = useState('')

  const save = (next) => {
    setCards(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) }
    catch { alert('Gagal menyimpan di browser ini. Segera ekspor datamu.') }
  }
  const i = Math.min(index, Math.max(cards.length - 1, 0))
  const card = cards[i]
  const go = (step) => { setIndex((i + step + cards.length) % cards.length); setFlipped(false) }
  const shuffle = () => {
    const a = [...cards]
    for (let n = a.length - 1; n > 0; n--) {
      const r = Math.floor(Math.random() * (n + 1))
      ;[a[n], a[r]] = [a[r], a[n]]
    }
    save(a); setIndex(0); setFlipped(false)
  }
  const submit = (e) => {
    e.preventDefault()
    const clean = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, form[k].trim()]))
    if (!clean.word || !clean.meaning) return
    save(form.id
      ? cards.map((c) => (c.id === form.id ? { ...clean, id: form.id } : c))
      : [{ ...clean, id: crypto.randomUUID() }, ...cards])
    setForm(EMPTY)
  }
  const remove = (c) => {
    if (!confirm(`Hapus "${c.word}"?`)) return
    save(cards.filter((x) => x.id !== c.id))
    if (form.id === c.id) setForm(EMPTY)
  }
  const exportData = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' }))
    a.download = 'cards.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importData = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const d = JSON.parse(await file.text())
      if (!valid(d)) throw new Error()
      if (confirm(`Ganti semua kartu dengan ${d.length} kartu dari file ini?`)) { save(d); setIndex(0); setForm(EMPTY) }
    } catch { alert('File tidak valid. Pilih file cards.json hasil ekspor.') }
  }
  const q = query.toLowerCase()

  return (
    <main>
      <header>
        <h1>Flashcard Inggris</h1>
        <nav>
          {['belajar', 'kelola'].map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {t === 'belajar' ? 'Belajar' : 'Kelola kartu'}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'belajar' ? (card ? (
        <section>
          <button className="card" onClick={() => setFlipped(!flipped)}>
            {flipped ? (
              <><strong>{card.meaning}</strong><span>{card.example}</span><em>{card.translation}</em></>
            ) : (
              <><strong>{card.word}</strong><span>{card.example}</span><small>Ketuk untuk lihat arti</small></>
            )}
          </button>
          <div className="row">
            <button onClick={() => go(-1)}>Sebelumnya</button>
            <span>{i + 1} / {cards.length}</span>
            <button onClick={() => go(1)}>Berikutnya</button>
          </div>
          <button onClick={shuffle}>Acak urutan</button>
        </section>
      ) : <p>Belum ada kartu. Tambahkan di “Kelola kartu”.</p>) : (
        <section>
          <form onSubmit={submit}>
            {Object.keys(EMPTY).map((k) => (
              <label key={k}>{LABELS[k]}
                <input value={form[k]} required={k === 'word' || k === 'meaning'}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <div className="row">
              <button className="active">{form.id ? 'Simpan perubahan' : 'Tambah kartu'}</button>
              {form.id && <button type="button" onClick={() => setForm(EMPTY)}>Batal</button>}
            </div>
          </form>
          <div className="row">
            <button onClick={exportData}>Ekspor JSON</button>
            <label className="file">Impor JSON<input type="file" accept=".json" onChange={importData} /></label>
          </div>
          <input placeholder="Cari kata atau arti" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul>
            {cards.filter((c) => (c.word + ' ' + c.meaning).toLowerCase().includes(q)).map((c) => (
              <li key={c.id}>
                <div><b>{c.word}</b><br />{c.meaning}</div>
                <div className="row">
                  <button onClick={() => { setForm(c); scrollTo(0, 0) }}>Edit</button>
                  <button onClick={() => remove(c)}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
