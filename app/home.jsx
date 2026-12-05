import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Brand } from './brand.jsx';
import { FAQAccordion, LiquidLink, StatsCounter, TwistingRibbon } from './landing-ui.jsx';
import './theme.css';
import './home.css';

gsap.registerPlugin(ScrollTrigger);

const governmentSource = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2287674&lang=1&reg=1';

const faqs = [
  { question: 'What makes SafeWord show STOP?', answer: 'Signs of sensitive information, such as a spoken OTP or card number, can trigger STOP. Panic phrases and quick repeated agreement can also trigger it. An unexplained string of digits gets a warning first.' },
  { question: 'Does SafeWord record or upload my calls?', answer: 'Speech is processed on your device. SafeWord saves your trusted people in this browser and keeps audio and transcripts out of storage.' },
  { question: 'Which browser should I use?', answer: 'Open SafeWord directly in desktop Google Chrome. Chrome may ask you to download an English speech pack. The sample call works without microphone access.' },
  { question: 'Can SafeWord tell who is calling?', answer: 'You choose a trusted person and ask your shared question. SafeWord shows the question you saved. You decide whether the answer checks out.' },
  { question: 'Will it hang up or send a real text?', answer: 'The browser demo simulates the dropped call and SMS. During a real call, hang up yourself and call back using a number you already trust.' }
];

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
    });
    return () => motion.revert();
  }, []);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <div className="opening">
      <header className="site-header wrap">
        <Brand />
        <nav aria-label="Main navigation"><a href="#how">How it works</a><a href="#future" className="roadmap-link">What’s next</a><a href="#faq">FAQ</a></nav>
      </header>
      <main id="main">
        <section className="hero">
          <TwistingRibbon />
          <div className="hero-copy wrap">
            <div className="eyebrow" data-hero-enter><span className="dot"/> Protection during a call</div>
            <h1 data-hero-enter>Stop before<br/>you <em>share.</em></h1>
            <p data-hero-enter>When a caller rushes you to share a code, SafeWord gives you a moment to pause and check.</p>
            <div className="hero-action" data-hero-enter><LiquidLink>Try the live demo</LiquidLink><a href="#film" className="film-link">Watch the 30-second film</a></div>
          </div>
        </section>
        <section className="stats" aria-labelledby="stats-title">
          <div className="wrap stats-layout" data-reveal>
            <div><h2 className="eyebrow" id="stats-title">Cyber fraud complaints in India</h2><StatsCounter value={5387905} /></div>
            <div className="stats-notes"><p>Reported on the National Cyber Crime Reporting Portal from FY 2023–24 through FY 2025–26.</p><p>One person may file more than one complaint. <a href={governmentSource}>Ministry of Home Affairs figures ↗</a></p></div>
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
              <LiquidLink>Enter the live demo</LiquidLink>
            </div>
          </div>
        </section>
        <section id="faq" className="faq section" aria-labelledby="faq-title">
          <div className="wrap faq-layout">
            <h2 id="faq-title" data-reveal>Frequently asked questions.</h2>
            <div data-reveal><FAQAccordion items={faqs} /></div>
          </div>
        </section>
      </main>
      <footer className="wrap site-footer"><Brand/><p>Designed and developed by Pranav © 2026</p><a href="#main">Back to top ↑</a></footer>
    </div>
  </>;
}

const sampleLink = new URLSearchParams(location.search).get('demo') === '1';
if (sampleLink) location.replace('/demo/?sample=1');
else createRoot(document.getElementById('app')).render(<Home />);
