import { useState } from 'react'

const clean = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()

export default function Writing({ cards }) {
  const list = cards.filter((c) => c.example && c.translation)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [checked, setChecked] = useState({})

  if (!list.length) return <p>Isi contoh kalimat dan terjemahannya di kartu untuk mulai latihan.</p>
  const i = Math.min(index, list.length - 1)
  const c = list[i]
  const answer = answers[c.id] || ''
  const go = (step) => setIndex((i + step + list.length) % list.length)
  const retry = () => { setAnswers({ ...answers, [c.id]: '' }); setChecked({ ...checked, [c.id]: false }) }

  return (
    <section>
      <span>Soal {i + 1} / {list.length}</span>
      <p className="question">{c.translation}</p>
      <textarea rows={3} value={answer} placeholder="Tulis dalam bahasa Inggris"
        onChange={(e) => { setAnswers({ ...answers, [c.id]: e.target.value }); setChecked({ ...checked, [c.id]: false }) }} />
      <button className="active" disabled={!answer.trim()} onClick={() => setChecked({ ...checked, [c.id]: true })}>Periksa</button>
      {checked[c.id] && (
        <div role="status">
          <b>{clean(answer) === clean(c.example) ? 'Sama persis, benar!' : 'Berbeda dari contoh. Bandingkan:'}</b>
          <p>{c.example}</p>
          <small>Kata kunci: {c.word} ({c.meaning}). Kalimat lain bisa saja tetap benar.</small>
        </div>
      )}
      <div className="row">
        <button onClick={() => go(-1)}>Sebelumnya</button>
        <button onClick={retry}>Ulangi</button>
        <button onClick={() => go(1)}>Berikutnya</button>
      </div>
      <button onClick={() => setIndex(Math.floor(Math.random() * list.length))}>Soal acak</button>
    </section>
  )
}
