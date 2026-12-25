import { useEffect, useRef, useState } from 'react'

export default function Listening({ cards }) {
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const [loop, setLoop] = useState(false)
  const [minutes, setMinutes] = useState(30)
  const [withId, setWithId] = useState(true)
  const run = useRef(0)
  const timer = useRef()
  const lock = useRef()
  const supported = 'speechSynthesis' in window

  const halt = () => {
    run.current++
    clearTimeout(timer.current)
    if (supported) speechSynthesis.cancel()
    lock.current?.release().catch(() => {})
    lock.current = null
  }
  const stop = () => { halt(); setPlaying(false) }
  useEffect(() => halt, [])

  const play = (from = 0) => {
    halt()
    if (!cards.length) return
    const id = run.current
    const end = loop ? Date.now() + minutes * 60000 : 0
    setPlaying(true)
    navigator.wakeLock?.request('screen')
      .then((l) => { if (id === run.current) lock.current = l; else l.release() })
      .catch(() => {})

    const card = (n) => {
      if (id !== run.current) return
      if (end && Date.now() >= end) return stop()
      if (n >= cards.length) return end ? card(0) : stop()
      setIndex(n)
      const c = cards[n]
      const parts = [[c.word, 'en-US'], [c.example, 'en-US'], ...(withId ? [[c.translation, 'id-ID']] : [])]
        .filter(([text]) => text)
      const say = (p) => {
        if (id !== run.current) return
        if (p >= parts.length) { timer.current = setTimeout(() => card(n + 1), 1500); return }
        const u = new SpeechSynthesisUtterance(parts[p][0])
        u.lang = parts[p][1]
        u.rate = 0.9
        u.onend = u.onerror = () => { if (id === run.current) timer.current = setTimeout(() => say(p + 1), 700) }
        speechSynthesis.speak(u)
      }
      say(0)
    }
    card(from)
  }

  if (!supported) return <p>Browser ini tidak mendukung suara. Coba Chrome atau Safari terbaru.</p>
  if (!cards.length) return <p>Belum ada kartu.</p>
  const current = cards[Math.min(index, cards.length - 1)]

  return (
    <section>
      <label><input type="checkbox" checked={loop} disabled={playing} onChange={(e) => setLoop(e.target.checked)} /> Ulangi playlist</label>
      {loop && (
        <label>Selama{' '}
          <select value={minutes} disabled={playing} onChange={(e) => setMinutes(Number(e.target.value))}>
            <option value={30}>30 menit</option>
            <option value={60}>1 jam</option>
            <option value={120}>2 jam</option>
          </select>
        </label>
      )}
      <label><input type="checkbox" checked={withId} disabled={playing} onChange={(e) => setWithId(e.target.checked)} /> Bacakan terjemahan Indonesia</label>
      <button className="active" onClick={() => (playing ? stop() : play())}>{playing ? 'Stop' : 'Play'}</button>
      <ul>
        {cards.map((c) => (
          <li key={c.id} className={playing && c.id === current.id ? 'now' : ''}>
            <div><b>{c.word}</b><br />{c.example}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}
