import { useCallback, useState } from 'react'
import { useLenis } from './hooks/useLenis'
import { useReveal } from './hooks/useReveal'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { Hero } from './components/Hero'
import { About } from './components/About'
import { Stack } from './components/Stack'
import { Projects } from './components/Projects'
import { Experience } from './components/Experience'
import { Contact } from './components/Contact'
import { ChatAssistant } from './components/ChatAssistant'
import { Footer } from './components/Footer'

function App() {
  useLenis()
  useReveal()

  /* Two flags, not one: `ready` starts the hero reveal the moment the counter
     hits 100, while the overlay stays mounted for the length of its wipe. */
  const [ready, setReady] = useState(false)
  const [overlayGone, setOverlayGone] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])
  const handleGone = useCallback(() => setOverlayGone(true), [])

  return (
    <>
      <Starfield />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-(--radius) focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      <Nav />

      <main id="main">
        <Hero ready={ready} />
        <About />
        <Stack />
        <Projects />
        <Experience />
        <Contact />
      </main>

      <Footer />
      <ChatAssistant
        open={chatOpen}
        onOpen={() => setChatOpen(true)}
        onClose={() => setChatOpen(false)}
      />

      {!overlayGone && (
        <Preloader onReady={handleReady} onGone={handleGone} />
      )}
    </>
  )
}

/** Decorative. All motion lives in index.css — no JS, no scroll listener. */
function Starfield() {
  return (
    <div className="starfield" aria-hidden="true">
      <div className="star-layer star-layer--far" />
      <div className="star-layer star-layer--mid" />
      <div className="star-layer star-layer--near" />
    </div>
  )
}

export default App
