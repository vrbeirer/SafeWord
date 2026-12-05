import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Arrow, Brand } from './brand.jsx';
import './theme.css';
import './home.css';

gsap.registerPlugin(ScrollTrigger);

const bars = [3, 5, 4, 10, 16, 8, 26, 42, 20, 34, 65, 109, 76, 35, 22, 43, 83, 135, 93, 51, 21, 33, 66, 102, 63, 26, 14, 5, 2, 2, 2, 2, 2, 2, 2];

function SignalTrace() {
  return <svg className="signal-trace" viewBox="0 0 450 300" aria-hidden="true">
    <path d="M12 150H438" stroke="#d0dce7" />
    {bars.map((height, index) => <line key={index} x1={19 + index * 12} x2={19 + index * 12} y1={150 - height / 2} y2={150 + height / 2} stroke={index < 28 ? '#365b82' : '#8ba2b8'} strokeWidth={index < 28 ? 5 : 3} strokeLinecap="round" />)}
    <line x1="348" x2="348" y1="34" y2="261" stroke="#365b82" strokeDasharray="4 5" />
    <rect x="321" y="260" width="54" height="24" rx="3" fill="#365b82" />
    <text x="348" y="276" textAnchor="middle" fill="white" fontSize="10" fontFamily="monospace" letterSpacing="1.1">PAUSE</text>
  </svg>;
}

const steps = [
  { title: 'Set up your trusted people', text: 'Save a private question and answer for each person you want to verify.' },
  { title: 'Start listening', text: 'Open the demo in desktop Chrome. Try spelling a name, reading a number, then saying “my OTP is” with a made-up code.' },
  { title: 'Pause and check', text: 'If SafeWord shows STOP, pause the conversation. Choose who you want to check and ask your private question.' }
];

function Home() {
  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-hero-enter]', { y: 22, autoAlpha: 0, duration: 0.65, stagger: 0.11, ease: 'power3.out', clearProps: 'opacity,visibility,transform' });
      gsap.utils.toArray('[data-reveal]').forEach(element => gsap.from(element, {
        y: 28, autoAlpha: 0, duration: 0.58, ease: 'power2.out', clearProps: 'opacity,visibility,transform',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true }
      }));
      gsap.to('.field-scan', { xPercent: 82, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.65 } });
    });
    return () => motion.revert();
  }, []);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <div className="opening">
      <header className="site-header wrap">
        <Brand />
        <nav aria-label="Main navigation"><a href="#film">Film</a><a href="#how">How it works</a><a href="#future">What’s next</a></nav>
        <a className="button header-demo" href="/demo/">Try the demo <Arrow diagonal /></a>
      </header>
      <main id="main">
        <section className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow" data-hero-enter><span className="dot"/> Protection during a call</div>
            <h1 data-hero-enter>Stop before<br/>you <em>share.</em></h1>
            <p data-hero-enter>When a caller rushes you to share a code, SafeWord gives you a moment to pause and check.</p>
            <div className="hero-action" data-hero-enter><a className="button" href="/demo/">Try the live demo <Arrow /></a><a href="#film" className="film-link">Watch the 30-second film</a></div>
          </div>
          <div className="hero-instrument" aria-label="Illustration of a voice signal being interrupted">
            <div className="instrument-top"><span>Voice signal</span><span><i/> On-device</span></div>
            <SignalTrace />
            <div className="field-scan" aria-hidden="true" />
            <div className="reticle reticle-nw"/><div className="reticle reticle-ne"/><div className="reticle reticle-sw"/><div className="reticle reticle-se"/>
            <div className="instrument-bottom"><span>Speech stays on your device</span><svg viewBox="0 0 64 20" aria-hidden="true" fill="none"><path d="M1 10h12l4-7 4 14 5-11 4 4h11m8-8v16m7-16v16" stroke="currentColor" strokeWidth="1.5"/></svg></div>
          </div>
        </section>
        <section id="film" className="film section" aria-labelledby="film-title">
          <div className="wrap">
            <div className="section-top" data-reveal><span className="eyebrow">The film</span><span className="mono">00:30</span></div>
            <h2 id="film-title" data-reveal>One call. One pause.</h2>
            <div className="film-frame" data-reveal>
              <video controls playsInline preload="metadata" poster="/film-poster.webp" aria-label="SafeWord product film">
                <source src="/safeword-film.mp4" type="video/mp4" />
                <track kind="captions" src="/film-captions.vtt" srcLang="en" label="English" />
                Your browser cannot play this video. <a href="/safeword-film.mp4">Download the film</a>.
              </video>
            </div>
          </div>
        </section>
        <section id="how" className="how section" aria-labelledby="how-title">
          <div className="wrap">
            <div className="eyebrow" data-reveal>How it works</div>
            <div className="how-heading" data-reveal><h2 id="how-title">A second to<br/>think clearly.</h2><p>Scam calls use pressure. SafeWord gives you a clear action while you still have time to keep information private.</p></div>
            <ol className="steps">
              {steps.map(({ title, text }, index) => <li key={title} data-reveal><span className="step-index" aria-hidden="true">0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}
            </ol>
          </div>
        </section>
        <section id="future" className="future section" aria-labelledby="future-title">
          <div className="wrap future-layout">
            <div data-reveal><div className="eyebrow">Where it goes</div><h2 id="future-title">Built for the call itself.</h2></div>
            <div className="future-copy" data-reveal>
              <div><h3>Today</h3><p>The browser demo shows what an on-device pause feels like.</p></div>
              <div><h3>Next</h3><p>A phone app you set up once. The first milestone is a private alert you can see or feel during a real call. Caller context can come later.</p></div>
              <a className="button" href="/demo/">Enter the live demo <Arrow diagonal /></a>
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap site-footer"><Brand/><a href="#main">Back to top ↑</a></footer>
    </div>
  </>;
}

const sampleLink = new URLSearchParams(location.search).get('demo') === '1';
if (sampleLink) location.replace('/demo/?sample=1');
else createRoot(document.getElementById('app')).render(<Home />);
