const key = 'safeword.people';

export function readPeople(storage = localStorage) {
  try {
    const people = JSON.parse(storage.getItem(key));
    if (Array.isArray(people)) return people.filter(person => person && ['id', 'name', 'role', 'question', 'answer'].every(field => typeof person[field] === 'string'));
    const previous = JSON.parse(storage.getItem('safeword.setup'));
    if (previous?.contact && previous?.question && previous?.answer) {
      return [{ id: 'first-contact', name: previous.contact, role: '', question: previous.question, answer: previous.answer }];
    }
  } catch {
    // Storage errors are reported when the user tries to save.
  }
  return [];
}

export function savePeople(people, storage = localStorage) {
  storage.setItem(key, JSON.stringify(people));
  storage.removeItem('safeword.setup');
}
