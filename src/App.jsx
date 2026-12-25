import { useEffect, useState } from 'react'
import Listening from './Listening.jsx'
import Writing from './Writing.jsx'
import BulkAdd from './BulkAdd.jsx'
import seed from './data/cards.json'

const EMPTY = { word: '', meaning: '', example: '', translation: '' }
const LABELS = { word: 'Kata / frasa', meaning: 'Arti', example: 'Contoh kalimat', translation: 'Terjemahan contoh' }
const valid = (d) => Array.isArray(d) && d.every((c) => c && c.id && Object.keys(EMPTY).every((k) => typeof c[k] === 'string'))

export default function App() {
  const [cards, setCards] = useState(seed)
  const [sha, setSha] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('Memuat data…')
  const [tab, setTab] = useState('belajar')
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [query, setQuery] = useState('')

  useEffect(() => {
    fetch('/api/cards')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setCards(d.cards); setSha(d.sha); setStatus('') })
      .catch(() => setStatus('Gagal memuat dari GitHub. Kartu hanya bisa dibaca.'))
  }, [])

  const save = async (next) => {
    if (!sha || busy) return false
    const pin = localStorage.getItem('pin') || prompt('Masukkan PIN edit')
    if (!pin) return false
    setBusy(true); setStatus('Menyimpan…')
    try {
      const r = await fetch('/api/cards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-pin': pin },
        body: JSON.stringify({ cards: next, sha }),
      })
      const d = await r.json()
      if (r.status === 401) localStorage.removeItem('pin')
      if (!r.ok) throw new Error(d.error)
      localStorage.setItem('pin', pin)
      setCards(next); setSha(d.sha); setStatus('Tersimpan ke cards.json')
      return true
    } catch (e) {
      setStatus(`Gagal menyimpan: ${e.message}`)
      return false
    } finally {
      setBusy(false)
    }
  }
  const i = Math.min(index, Math.max(cards.length - 1, 0))
  const card = cards[i]
  const go = (step) => { setIndex((i + step + cards.length) % cards.length); setFlipped(false) }
  const shuffle = () => { setIndex(Math.floor(Math.random() * cards.length)); setFlipped(false) }
  const submit = async (e) => {
    e.preventDefault()
    const clean = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, form[k].trim()]))
    if (!clean.word || !clean.meaning) return
    const ok = await save(form.id
      ? cards.map((c) => (c.id === form.id ? { ...clean, id: form.id } : c))
      : [{ ...clean, id: crypto.randomUUID() }, ...cards])
    if (ok) setForm(EMPTY)
  }
  const remove = async (c) => {
    if (!confirm(`Hapus "${c.word}"?`)) return
    const ok = await save(cards.filter((x) => x.id !== c.id))
    if (ok && form.id === c.id) setForm(EMPTY)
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
      if (confirm(`Ganti semua kartu dengan ${d.length} kartu dari file ini?`)) { if (await save(d)) { setIndex(0); setForm(EMPTY) } }
    } catch { alert('File tidak valid. Pilih file cards.json hasil ekspor.') }
  }
  const q = query.toLowerCase()

  return (
    <main>
      <header>
        <h1>Flashcard Inggris</h1>
        <nav>
          {['belajar', 'listening', 'writing', 'kelola'].map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {{ belajar: 'Belajar', listening: 'Listening', writing: 'Writing', kelola: 'Kelola kartu' }[t]}
            </button>
          ))}
        </nav>
      </header>
      <p role="status">{status}</p>

      {tab === 'listening' && <Listening cards={cards} />}
      <div hidden={tab !== 'writing'}><Writing cards={cards} /></div>
      {(tab === 'belajar' || tab === 'kelola') && (tab === 'belajar' ? (card ? (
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
          <button onClick={shuffle}>Kartu acak</button>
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
              <button className="active" disabled={!sha || busy}>{form.id ? 'Simpan perubahan' : 'Tambah kartu'}</button>
              {form.id && <button type="button" onClick={() => setForm(EMPTY)}>Batal</button>}
            </div>
          </form>
          <BulkAdd cards={cards} save={save} disabled={!sha || busy} />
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
                  <button disabled={!sha || busy} onClick={() => remove(c)}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
