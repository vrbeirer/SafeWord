import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Arrow, Brand } from './brand.jsx';
import { createDetector } from './detect.mjs';
import { readPeople, savePeople } from './people.mjs';
import { listen, prepareSpeech, speechUnavailable } from './speech.mjs';
import { Waveform } from './waveform.jsx';
import './theme.css';
import './call.css';

const samplePage = ['sample', 'demo'].some(key => new URLSearchParams(location.search).get(key) === '1');
const alerts = {
  private: 'That sounds like private information. Pause before you share anything else.',
  'continued-digits': 'Call flagged. Stop sharing numbers and check who’s calling.',
  compliance: 'You’re agreeing quickly. Take a moment before you continue.',
  panic: 'You sound under pressure. Take a moment before you continue.'
};

function Primary({ children, onClick, disabled, type = 'button', form }) {
  return <button className="button primary" type={type} onClick={onClick} disabled={disabled} form={form}>{children}<Arrow/></button>;
}

function PersonSelect({ people, value, onChange, optional = false }) {
  return <label className="person-select">{optional ? 'Who might be calling?' : 'Who are they claiming to be?'}
    <select value={value} onChange={event => onChange(event.target.value)}>
      {optional && <option value="">Choose after an alert</option>}
      {people.map(person => <option key={person.id} value={person.id}>{person.name}{person.role ? ` · ${person.role}` : ''}</option>)}
    </select>
  </label>;
}

function PersonForm({ person, onSave }) {
  const form = useRef(null);
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form.current)].map(([key, value]) => [key, value.trim()]));
    for (const [field, min] of Object.entries({ name: 1, role: 1, question: 8, answer: 4 })) {
      if (values[field].length >= min) continue;
      const input = form.current.elements[field];
      input.setCustomValidity(min === 1 ? 'Enter a value.' : `Enter at least ${min} characters.`);
      input.reportValidity();
      return;
    }
    onSave({ ...values, id: person?.id ?? crypto.randomUUID() });
  }

  return <form ref={form} id="person-form" className="person-form" onSubmit={submit} onChange={event => event.target.setCustomValidity('')}>
    <div className="form-pair">
      <label>Name<input name="name" autoComplete="off" required maxLength={60} defaultValue={person?.name} placeholder="e.g. Asha" /></label>
      <label>Relationship<input name="role" autoComplete="off" required maxLength={60} defaultValue={person?.role} placeholder="e.g. Friend" /></label>
    </div>
    <label>Secret question<input name="question" autoComplete="off" required minLength={8} maxLength={120} defaultValue={person?.question} /></label>
    <label>Secret answer<input name="answer" type="password" autoComplete="off" required minLength={4} maxLength={120} defaultValue={person?.answer} /></label>
  </form>;
}

function CallDemo() {
  const [saved] = useState(readPeople);
  const [people, setPeople] = useState(saved);
  const [view, setView] = useState(saved.length ? 'idle' : 'people');
  const [selected, setSelected] = useState('');
  const [checking, setChecking] = useState('');
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('');
  const [warning, setWarning] = useState('');
  const [reason, setReason] = useState('private');
  const [sample, setSample] = useState(false);
  const [cooled, setCooled] = useState(false);
  const session = useRef({ id: 0, stop: null });
  const warningTimer = useRef(null);
  const heading = useRef(null);

  const contact = people.find(person => person.id === checking) ?? people[0];

  function end() {
    const previous = session.current;
    session.current = { id: previous.id + 1, stop: null };
    previous.stop?.();
    clearTimeout(warningTimer.current);
  }

  function goIdle(message = '') {
    end();
    setWarning('');
    setStatus(message);
    setView('idle');
  }

  function save(person) {
    const list = editing ? people.map(item => item.id === person.id ? person : item) : [...people, person];
    try {
      savePeople(list);
      setPeople(list);
      setStatus('');
      setView('people');
    } catch {
      setStatus('Allow browser storage to save your trusted people.');
    }
  }

  function remove(person) {
    const list = people.filter(item => item.id !== person.id);
    try {
      savePeople(list);
      setPeople(list);
      if (selected === person.id) setSelected('');
      setStatus('');
      setView('people');
    } catch {
      setStatus('Could not save the change. Try again.');
    }
  }

  function edit(person = null) {
    setStatus('');
    setEditing(person);
    setView('edit');
  }

  function stop(next) {
    end();
    setReason(next);
    setChecking(selected || people[0]?.id || '');
    setWarning('');
    setView('interrupt');
    navigator.vibrate?.([55, 40, 55]);
  }

  function signal(item) {
    if (item === 'digits-warning' || item === 'digits-reminder') {
      clearTimeout(warningTimer.current);
      setWarning(item === 'digits-warning' ? 'Think before you share those numbers.' : 'Still reading numbers? Pause and check who’s asking.');
      warningTimer.current = setTimeout(() => setWarning(''), item === 'digits-warning' ? 3400 : 4300);
      return;
    }
    stop(item);
  }

  async function start(isSample = false) {
    end();
    const id = session.current.id;
    setSample(isSample);
    setWarning('');
    setStatus('Preparing private listening…');
    if (isSample) {
      setView('listening');
      const detect = createDetector();
      const phrases = [[750, 'four nine two seven'], [4050, 'four nine two seven six'], [6425, 'four nine two seven six one']];
      const timers = phrases.map(([delay, transcript]) => setTimeout(() => {
        if (session.current.id !== id) return;
        const item = detect(transcript, false);
        if (item) signal(item);
      }, delay));
      session.current.stop = () => timers.forEach(clearTimeout);
      return;
    }
    setView('starting');
    try {
      const Recognition = await prepareSpeech(message => { if (session.current.id === id) setStatus(message); });
      if (session.current.id !== id) return;
      session.current.stop = listen(Recognition, {
        ready: () => setView('listening'),
        signal,
        failed: goIdle
      });
    } catch (error) {
      if (session.current.id === id) goIdle(error instanceof DOMException ? speechUnavailable : error.message);
    }
  }

  useEffect(() => {
    document.documentElement.dataset.screen = view;
    heading.current?.focus({ preventScroll: true });
    if (view === 'drop') {
      const timer = setTimeout(() => setCooled(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [view]);

  useEffect(() => {
    function fallback(event) {
      if (!samplePage || event.repeat || event.code !== 'F8' || !['idle', 'starting', 'listening'].includes(view)) return;
      event.preventDefault();
      stop('private');
    }
    const leave = () => {
      if (['starting', 'listening'].includes(view)) goIdle();
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('keydown', fallback);
    return () => {
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('keydown', fallback);
    };
  }, [view, selected, people]);

  const titles = {
    people: 'Trusted people', edit: editing ? 'Edit trusted person' : 'Add a trusted person',
    idle: 'Ready to listen.', starting: 'Getting ready.', listening: 'Listening.', interrupt: 'STOP',
    verify: 'Ask your question.', escape: 'Take a moment.', drop: 'Connection lost.'
  };

  return <div className={`call-shell view-${view}`}>
    <header className="call-header">
      <Brand />
      {view === 'idle' ? <button className="text-button" type="button" onClick={() => { setStatus(''); setView('people'); }}>Trusted people</button>
        : ['people', 'edit'].includes(view) ? <span className="eyebrow">Live demo</span> : null}
    </header>
    <main className="call-main">
      <div className="call-body">
        {view === 'listening' && <div className="reading"><span className="dot"/> {sample ? 'Sample call' : 'Microphone active'}</div>}
        {view === 'interrupt' && <div className="alert-mark" aria-hidden="true"><span/><span/></div>}
        <h1 ref={heading} tabIndex="-1" id="title" aria-describedby={view === 'interrupt' ? 'stop-reason' : undefined}>{titles[view]}</h1>
        {view === 'people' && <>
          <p className="call-copy">Save a private question for each person you trust.</p>
          <ul className="people-list">{people.map(person => <li key={person.id}>
            <span className="initial" aria-hidden="true">{person.name.slice(0, 1).toUpperCase()}</span>
            <span className="person-name">{person.name}{person.role && <small>{person.role}</small>}</span>
            <button className="text-button" type="button" aria-label={`Edit ${person.name}`} onClick={() => edit(person)}>Edit</button>
          </li>)}</ul>
        </>}
        {view === 'edit' && <><p className="call-copy">Use an answer only this person would know.</p><PersonForm key={editing?.id ?? 'new'} person={editing} onSave={save} /></>}
        {view === 'idle' && <>
          <p className="call-copy">Use headphones and start listening before a call.</p>
          <PersonSelect people={people} value={selected} onChange={setSelected} optional />
          <p className="test-tip">Testing? Say “my OTP is” and read a made-up code.</p>
        </>}
        {view === 'listening' && <>
          <p className="call-copy">{sample ? 'See the warnings and how SafeWord flags a call.' : 'Your speech stays on this device.'}</p>
          <div className="meter"><Waveform sample={sample}/></div>
          <p className="warning" role="status">{warning}</p>
        </>}
        {view === 'interrupt' && <p className="call-copy" id="stop-reason">{alerts[reason]}</p>}
        {view === 'verify' && contact && <>
          <PersonSelect people={people} value={contact.id} onChange={setChecking} />
          <blockquote dir="auto">{contact.question}</blockquote>
        </>}
        {view === 'escape' && <p className="call-copy">Hang up on your phone if you can. The demo can show what a dropped call would look like.</p>}
        {view === 'drop' && <><p className="call-copy">Poor network connection</p><p className="toast" role="status">SMS sent to {contact?.name} ✓ <span>Simulation</span></p></>}
        {(view === 'starting' || status && ['idle', 'people', 'edit'].includes(view)) && <p className="call-status" role="status">{status}</p>}
      </div>
      <div className="call-controls">
        {view === 'people' && <>
          {people.length > 0 && <button className="text-button secondary" type="button" onClick={() => edit()}>+ Add another person</button>}
          <Primary onClick={people.length ? () => goIdle() : () => edit()}>{people.length ? 'Continue' : 'Add a person'}</Primary>
        </>}
        {view === 'edit' && <>
          <div className="form-actions"><button className="text-button" type="button" onClick={() => { setStatus(''); setView('people'); }}>Cancel</button>
            {editing && <button className="text-button" type="button" onClick={() => remove(editing)}>Remove person</button>}</div>
          <Primary type="submit" form="person-form">Save person</Primary>
        </>}
        {view === 'idle' && <>
          {samplePage && <button className="text-button secondary" type="button" onClick={() => start(true)}>Play sample call</button>}
          {!samplePage && status && <a className="text-button secondary" href="/demo/?sample=1">Try a sample call</a>}
          <Primary onClick={() => start()}>Start listening</Primary>
        </>}
        {view === 'starting' && <Primary onClick={() => goIdle()}>Cancel</Primary>}
        {view === 'listening' && <Primary onClick={() => goIdle()}>Stop listening</Primary>}
        {view === 'interrupt' && <Primary onClick={() => setView('verify')}>Check who’s calling</Primary>}
        {view === 'verify' && <>
          <button className="text-button secondary" type="button" onClick={() => goIdle()}>They knew the answer</button>
          <Primary onClick={() => setView('escape')}>They didn’t know</Primary>
        </>}
        {view === 'escape' && <Primary onClick={() => { setCooled(false); setView('drop'); }}>Show call drop</Primary>}
        {view === 'drop' && <Primary disabled={!cooled} onClick={() => goIdle()}>Done</Primary>}
      </div>
    </main>
  </div>;
}

createRoot(document.getElementById('app')).render(<CallDemo />);
