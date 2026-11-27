import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

type EventDetails = {
  type: string
  start: string
  venue: string
  place: string
}

type AudioContextConstructor = typeof AudioContext

declare global {
  interface Window {
    webkitAudioContext?: AudioContextConstructor
  }
}

const EVENTS: EventDetails[] = [
  {
    type: 'Marriage',
    start: '2026-12-13T19:00:00+05:30',
    venue: 'Surya Prabha function Hall',
    place: 'Narava,Visakhapatnam, Andhra Pradesh 530012',// Kotta Narava, Andhra Pradesh 530012
  },
  // will use this
  // {
  //   type: 'Reception',
  //   start: '2027-02-18T18:00:00+05:30',
  //   venue: 'Reception Hall Name',
  //   place: 'Area, City',
  // },
  
]

const FALLING = ['🌹', '🌸', '🪶', '💗', '🌷', '🤍', '🌺', '🪶']
const wedding = new Date(EVENTS[0].start)

function formatDate(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    ...options,
  }).format(date)
}

function App() {
  const [coverOpen, setCoverOpen] = useState(false)
  const [coverGone, setCoverGone] = useState(false)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0 })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scratchRef = useRef<HTMLDivElement>(null)
  const songRef = useRef<HTMLAudioElement>(null)
  const drawingRef = useRef(false)
  const revealedRef = useRef(false)
  const scratchPointRef = useRef<{ x: number; y: number } | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const tuneTimerRef = useRef<number | null>(null)
  const useTuneRef = useRef(false)

  useEffect(() => {
    document.body.classList.toggle('locked', !coverGone)
    return () => document.body.classList.remove('locked')
  }, [coverGone])

  useEffect(() => {
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.floor((wedding.getTime() - Date.now()) / 1000))
      setCountdown({
        d: Math.floor(remaining / 86400),
        h: Math.floor(remaining / 3600) % 24,
        m: Math.floor(remaining / 60) % 60,
        s: remaining % 60,
      })
    }
    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!coverGone) return
    document.querySelectorAll('main section > :not(#events), .event').forEach((element) => {
      element.classList.add('reveal')
    })
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('show')
        })
      },
      { threshold: 0.15 },
    )
    document.querySelectorAll('.reveal').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [coverGone])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return
    context.globalCompositeOperation = 'source-over'
    context.fillStyle = '#e58aa5'
    context.fillRect(0, 0, 280, 110)
    context.globalCompositeOperation = 'destination-out'
  }, [])

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (Context) audioContextRef.current = new Context()
    }
    return audioContextRef.current
  }

  const stopTune = () => {
    if (tuneTimerRef.current !== null) {
      window.clearInterval(tuneTimerRef.current)
      tuneTimerRef.current = null
    }
    setMusicPlaying(false)
  }

  const startTune = () => {
    const audio = getAudioContext()
    if (!audio) return
    void audio.resume()
    const notes = [523, 659, 784, 1047, 784, 659]
    let noteIndex = 0

    const play = () => {
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      const now = audio.currentTime
      oscillator.frequency.value = notes[noteIndex++ % notes.length]
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9)
      oscillator.connect(gain).connect(audio.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.9)
    }

    play()
    tuneTimerRef.current = window.setInterval(play, 500)
    setMusicPlaying(true)
  }

  const toggleMusic = () => {
    const audio = getAudioContext()
    if (audio) void audio.resume()

    if (useTuneRef.current) {
      if (tuneTimerRef.current === null) startTune()
      else stopTune()
      return
    }

    const song = songRef.current
    if (!song) return
    if (!song.paused) {
      song.pause()
      setMusicPlaying(false)
      return
    }

    void song.play().then(
      () => setMusicPlaying(true),
      () => {
        useTuneRef.current = true
        startTune()
      },
    )
  }

  const openCover = () => {
    if (coverOpen) return
    setCoverOpen(true)
    toggleMusic()
    window.setTimeout(() => setCoverGone(true), 2400)
  }

  const burst = (rect: DOMRect) => {
    const icons = ['❤️', '💖', '💕', '💗', '💘']
    for (let i = 0; i < 36; i++) {
      const heart = document.createElement('span')
      heart.className = 'heart'
      heart.textContent = icons[i % icons.length]
      const angle = Math.random() * Math.PI * 2
      const distance = 60 + Math.random() * 130
      heart.style.cssText = [
        `left:${rect.left + rect.width / 2}px`,
        `top:${rect.top + rect.height / 2}px`,
        `font-size:${14 + Math.random() * 16}px`,
        `--x:${Math.cos(angle) * distance}px`,
        `--y:${Math.sin(angle) * distance - 60}px`,
      ].join(';')
      document.body.appendChild(heart)
      window.setTimeout(() => heart.remove(), 1500)
    }
  }

  const checkScratch = () => {
    if (revealedRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return
    const pixels = context.getImageData(0, 0, 280, 110).data
    let cleared = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === 0) cleared++
    if (cleared / (280 * 110) < 0.20) return
    revealedRef.current = true
    canvas.classList.add('done')
    if (scratchRef.current) burst(scratchRef.current.getBoundingClientRect())
  }

  const rub = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return
    const rect = canvas.getBoundingClientRect()
    const point = {
      x: ((event.clientX - rect.left) * 280) / rect.width,
      y: ((event.clientY - rect.top) * 110) / rect.height,
    }
    context.beginPath()
    if (scratchPointRef.current) {
      context.moveTo(scratchPointRef.current.x, scratchPointRef.current.y)
      context.lineTo(point.x, point.y)
      context.lineWidth = 48
      context.lineCap = 'round'
      context.stroke()
    }
    context.beginPath()
    context.arc(point.x, point.y, 24, 0, Math.PI * 2)
    context.fill()
    scratchPointRef.current = point
  }

  const addToCalendar = (event: EventDetails) => {
    const start = new Date(event.start)
    const iso = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
    const location = `${event.venue}, ${event.place}`.replace(/,/g, '\\,')
    const calendar = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//invite//EN',
      'BEGIN:VEVENT',
      `UID:${iso(start)}@invite`,
      `DTSTAMP:${iso(new Date())}`,
      `DTSTART:${iso(start)}`,
      `DTEND:${iso(new Date(start.getTime() + 3 * 36e5))}`,
      `SUMMARY:${event.type}`,
      `LOCATION:${location}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const url = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${event.type}.ics`
    link.click()
    URL.revokeObjectURL(url)
  }

  const petals = useMemo(
    () =>
      Array.from({ length: 22 }, (_, index) => ({
        icon: FALLING[index % FALLING.length],
        left: `${Math.random() * 96}vw`,
        size: `${12 + Math.random() * 12}px`,
        opacity: 0.45 + Math.random() * 0.4,
        duration: `${8 + Math.random() * 8}s`,
        delay: `${-Math.random() * 16}s`,
        drift: `${Math.random() * 100 - 50}px`,
      })),
    [],
  )

  return (
    <>
      <button
        type="button"
        className={`cover bright${coverOpen ? ' open' : ''}${coverGone ? ' gone' : ''}`}
        onClick={openCover}
        aria-label="Open wedding invitation"
      >
        <span className="env">
          <span className="letter">Venkatesh Prasad<br />&amp;<br />Sowmya</span>
          <span className="pocket" />
          <span className="flap" />
          <span className="seal">V&amp;S</span>
        </span>
        <span className="small">Touch here to open</span>
      </button>

      <button
        type="button"
        className="music"
        onClick={toggleMusic}
        aria-label={musicPlaying ? 'Pause music' : 'Play music'}
      >
        {musicPlaying ? (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <audio ref={songRef} src="/music.wav" loop />

      {petals.map((petal, index) => (
        <span
          key={index}
          className="petal"
          aria-hidden="true"
          style={{
            left: petal.left,
            fontSize: petal.size,
            opacity: petal.opacity,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
            ['--drift' as string]: petal.drift,
          }}
        >
          {petal.icon}
        </span>
      ))}

      <main>
        <section>
          <p className="small">Wedding Invitation</p>
          <h1>Venkatesh Prasad<br />&amp;<br />Sowmya</h1>
          <p>With the blessings of our families,<br />please join us as we begin our life together.</p>
          <div className="person"><h3>Venkatesh Prasad</h3><p>Son of Mr. Ramarao &amp; Mrs. Jaya Lalitha</p></div>
          <div className="person"><h3>Sowmya</h3><p>Daughter of Mr. Sri Rama chandra murthy &amp; Mrs. Satya Bhanu</p></div>
        </section>

        <section>
          <p className="small">One day to remember</p>
          <h2>Save the Date</h2>
          <div className="scratch" ref={scratchRef}>
            <span>{formatDate(wedding, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <canvas
              ref={canvasRef}
              width="280"
              height="110"
              onPointerDown={(event) => {
                drawingRef.current = true
                scratchPointRef.current = null
                event.currentTarget.setPointerCapture(event.pointerId)
                rub(event)
              }}
              onPointerMove={(event) => {
                rub(event)
                checkScratch()
              }}
              onPointerUp={() => {
                drawingRef.current = false
                scratchPointRef.current = null
                checkScratch()
              }}
              onPointerCancel={() => {
                drawingRef.current = false
                scratchPointRef.current = null
              }}
            />
          </div>
          <p className="small" style={{ margin: '12px 0 36px' }}>scratch to reveal</p>
          <h2>Counting Down</h2>
          <div className="count">
            <div><b>{countdown.d}</b>DAYS</div>
            <div><b>{countdown.h}</b>HOURS</div>
            <div><b>{countdown.m}</b>MINS</div>
            <div><b>{countdown.s}</b>SECS</div>
          </div>
        </section>

        <section>
          <h2>Wedding Events</h2>
          <div>
            {EVENTS.map((event) => {
              const date = new Date(event.start)
              return (
                <div className="event" key={event.type}>
                  <p className="small">{event.type}</p>
                  <div className="day">{formatDate(date, { day: 'numeric' })}</div>
                  <p>
                    {formatDate(date, { month: 'long' })} {formatDate(date, { year: 'numeric' })} • {formatDate(date, { weekday: 'long' })}
                    <br />
                    {formatDate(date, { hour: 'numeric', minute: '2-digit' })}
                  </p>
                  <h2 style={{ margin: '14px 0 0' }}>{event.venue}</h2>
                  <p>{event.place}</p>
                  <a
                    className="btn"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.place}`)}`}
                  >
                    Open Map
                  </a>
                  <button type="button" className="btn" onClick={() => addToCalendar(event)}>Add to Calendar</button>
                </div>
              )
            })}
          </div>
        </section>

        <section>
          <h2>Our Moments</h2>
          <img className="photo" alt="Photo 1" src="/photos/photo1.png" />
          <img className="photo" alt="Photo 2" src="/photos/photo2.png" />
          <img className="photo" alt="Photo 3" src="/photos/photo3.png" />
        </section>

        <section><h1>See you there</h1><p>Your presence will make our day complete.</p></section>
      </main>
    </>
  )
}

export default App
