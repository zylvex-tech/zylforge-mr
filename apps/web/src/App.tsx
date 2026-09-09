import { useEffect } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import TrustStrip from './components/TrustStrip'
import Pillars from './components/Pillars'
import Pipeline from './components/Pipeline'
import Governance from './components/Governance'
import Universities from './components/Universities'
import Family from './components/Family'
import FinalCTA from './components/FinalCTA'
import Footer from './components/Footer'

export default function App() {
  // Reveal-on-scroll: progressive enhancement, disabled under reduced motion.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduce || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <TrustStrip />
        <Pillars />
        <Pipeline />
        <Governance />
        <Universities />
        <Family />
        <FinalCTA />
      </main>
      <Footer />
    </>
  )
}
