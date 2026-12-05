export function Brand() {
  return <a className="brand" href="/" aria-label="SafeWord home">
    <svg viewBox="0 0 44 40" aria-hidden="true"><path d="M2 24 12 10h7L9 24h8l-5 7H2zm21-18h6v29h-6zm10 0h6v29h-6z" fill="currentColor"/></svg>
    <span>SafeWord</span>
  </a>;
}

export function Arrow({ diagonal = false }) {
  return <svg className="arrow" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={diagonal ? 'M5 15 15 5M6 5h9v9' : 'M3 10h13m-5-5 5 5-5 5'}/>
  </svg>;
}
