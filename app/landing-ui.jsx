import { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Arrow } from './brand.jsx';

gsap.registerPlugin(ScrollTrigger);

/*! VengeanceUI component adaptations © 2025–2026 Ashutoshx7. MIT, see THIRD_PARTY_NOTICES.md. */
export function LiquidLink({ children }) {
  const filter = useId();
  return <a className="liquid-link" href="/demo/">
    <svg className="liquid-link-fill" viewBox="0 0 240 60" preserveAspectRatio="none" aria-hidden="true">
      <defs><filter id={filter} x="-14%" y="-50%" width="128%" height="200%">
        <feTurbulence type="fractalNoise" baseFrequency=".027 .075" numOctaves="1" seed="5" result="ripple" />
        <feDisplacementMap in="SourceGraphic" in2="ripple" scale="9" xChannelSelector="R" yChannelSelector="G" />
      </filter></defs>
      <path d="M-10 2 Q39 18 80 6 T166 7 T250 3 V80 H-10Z" filter={`url(#${filter})`} />
    </svg>
    <span>{children}<Arrow diagonal /></span>
  </a>;
}

const format = new Intl.NumberFormat('en-IN');

export function StatsCounter({ value }) {
  const ref = useRef(null);
  const final = `${format.format(value)}+`;
  useEffect(() => {
    const number = ref.current;
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      number.textContent = '0+';
      const count = { value: 0 };
      const animation = gsap.to(count, {
        value,
        duration: 1.35,
        ease: 'power2.out',
        paused: true,
        onUpdate: () => { number.textContent = `${format.format(Math.round(count.value))}+`; }
      });
      const play = () => animation.play();
      const trigger = ScrollTrigger.create({ trigger: number, start: 'top 91%', once: true, onEnter: play, onEnterBack: play });
      return () => { trigger.kill(); animation.kill(); number.textContent = final; };
    });
    return () => motion.revert();
  }, [value, final]);
  return <span className="stats-count"><span className="visually-hidden">{final}</span><span ref={ref} aria-hidden="true">{final}</span></span>;
}

export function FAQAccordion({ items }) {
  const [active, setActive] = useState(null);
  const namespace = useId();
  return <div className="faq-accordion">{items.map(({ question, answer }, index) => {
    const open = active === index;
    const row = `${namespace}-${index}`;
    return <div className="faq-item" key={question}>
      <h3><button type="button" id={`${row}-button`} aria-expanded={open} aria-controls={`${row}-answer`} onClick={() => setActive(open ? null : index)}>
        {question}<span className="faq-icon" aria-hidden="true" />
      </button></h3>
      <div className="faq-answer" id={`${row}-answer`} role="region" aria-labelledby={`${row}-button`} aria-hidden={!open} data-open={open}>
        <div><p>{answer}</p></div>
      </div>
    </div>;
  })}</div>;
}

const ribbonFace = [92, 127, 160];
const ribbonFolds = [[203, 218, 232], [143, 174, 203], [179, 200, 219]];
const segments = 150;

export function TwistingRibbon() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ink = canvas.getContext('2d');
    if (!ink) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let frame;
    let visible = true;

    function paint(time = 0) {
      const phase = motion.matches ? 0 : time * 0.00055;
      const amplitude = Math.min(height * .16, 39);
      const halfWidth = Math.min(width * .029, 29);
      const dx = width * 1.34 / segments;
      const spine = (p) => height * .64 + Math.sin(p * Math.PI * 3.5 + phase) * amplitude + Math.sin(p * Math.PI * 7 + phase * 1.35) * amplitude * .25;
      ink.clearRect(0, 0, width, height);
      let previous;
      for (let index = 0; index <= segments; index++) {
        const p = index / segments;
        const x = index * dx - width * .17;
        const y = spine(p);
        const dy = (spine(p + 1 / segments) - spine(p - 1 / segments)) * .5;
        const normal = Math.hypot(dx, dy) || 1;
        const twist = Math.cos(p * Math.PI * 6 + phase * .75);
        const offsetX = -dy / normal * halfWidth * twist;
        const offsetY = dx / normal * halfWidth * twist;
        const point = [x + offsetX, y + offsetY, x - offsetX, y - offsetY];
        if (previous) {
          const cycle = ((p * 2 + phase * .11) % 1) * 3;
          const base = ribbonFolds[Math.floor(cycle)];
          const next = ribbonFolds[(Math.floor(cycle) + 1) % 3];
          const mix = Math.abs(twist) ** 1.2;
          const rgb = base.map((channel, i) => {
            const fold = channel + (next[i] - channel) * (cycle % 1);
            return Math.round(fold + (ribbonFace[i] - fold) * mix);
          });
          ink.fillStyle = `rgb(${rgb.join(',')})`;
          ink.beginPath();
          ink.moveTo(previous[0], previous[1]);
          ink.lineTo(point[0], point[1]);
          ink.lineTo(point[2], point[3]);
          ink.lineTo(previous[2], previous[3]);
          ink.fill();
        }
        previous = point;
      }
    }

    function tick(time) {
      paint(time);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
      else paint();
    }
    const resize = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ink.setTransform(scale, 0, 0, scale, 0, 0);
      paint();
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    resize.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);
  return <canvas ref={ref} className="twisting-ribbon" aria-hidden="true" />;
}
