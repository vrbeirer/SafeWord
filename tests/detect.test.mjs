import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDetector } from '../app/detect.mjs';

test('detects spoken and formatted OTP, card, and Aadhaar patterns', () => {
  for (const input of ['four nine two seven six one', '492761', '4123-4567-8901-2345', '5678 1234 9876', '१२३४', 'zero 2 oh 4']) {
    assert.equal(createDetector()(input, false), 'digits', input);
  }
  const detect = createDetector();
  assert.equal(detect('four nine', true, 0), null);
  assert.equal(detect('two seven', false, 800), 'digits');
  assert.equal(detect('two seven', true, 6000), null);
  assert.equal(createDetector()('four people came at two today', true), null);
});

test('counts distinct quick replies and ignores interim rewrites and old results', () => {
  const detect = createDetector();
  assert.equal(detect('yes', false, 0), null);
  assert.equal(detect('yes', false, 100), null);
  assert.equal(detect('yes', true, 200), null);
  assert.equal(detect('haan', true, 1200), null);
  assert.equal(detect('okay', false, 2000), 'compliance');
  assert.equal(detect('okay', false, 5000), null);
  assert.equal(detect('thanks okay', false, 2500), null);
});

test('detects panic as soon as the phrase is recognizable', () => {
  for (const input of ["I'm scared", 'What do I do?', 'please help', 'मुझे डर लग रहा है']) {
    assert.equal(createDetector()(input, false), 'panic');
  }
  const detect = createDetector();
  assert.equal(detect('what do', true, 0), null);
  assert.equal(detect('I do', false, 800), 'panic');
});
