import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDetector } from '../app/detect.mjs';

test('a continuing unlabeled digit sequence produces two warnings before flagging the call', () => {
  const detect = createDetector();
  assert.equal(detect('four nine two', false, 0), null);
  assert.equal(detect('four nine two seven', false, 600), 'digits-warning');
  assert.equal(detect('4927', false, 3700), null);
  assert.equal(detect('four nine two seven six', false, 3800), 'digits-reminder');
  assert.equal(detect('49276', false, 4200), null);
  assert.equal(detect('four nine two seven six one', true, 4700), 'continued-digits');
});

test('separates digit labels from harmless spelling and phone numbers', () => {
  for (const input of ['P R A N A V', 'P. R. A. N. A. V.', 'my mobile number is eight seven six five four', '9876543210', '+91 98765 43210', 'that is four people at two today']) {
    assert.equal(createDetector()(input, false), null, input);
  }
  const detect = createDetector();
  assert.equal(detect('my OTP is', true, 0), null);
  assert.equal(detect('four nine two seven', false, 700), 'private');
  assert.equal(createDetector()('my mobile number is 9876543210, my OTP is 492761', false), 'private');
});

test('flags a private code or card pattern and preserves panic and compliance signals', () => {
  for (const input of ['the OTP is १२३४', 'one time code nine eight zero two', '4111 1111 1111 1111', 'my card number is 4111', 'the CVV is one two three']) {
    assert.equal(createDetector()(input, false), 'private', input);
  }
  assert.equal(createDetector()("I'm scared", false), 'panic');
  const detect = createDetector();
  assert.equal(detect('yes', true, 0), null);
  assert.equal(detect('haan', true, 1000), null);
  assert.equal(detect('okay', false, 2000), 'compliance');
  assert.equal(detect('okay', false, 6000), null);
});

test('continues a split digit run across results, without counting stale or repeated digits', () => {
  const detect = createDetector();
  assert.equal(detect('four nine', true, 0), null);
  assert.equal(detect('two seven', true, 950), 'digits-warning');
  assert.equal(detect('six', true, 4000), 'digits-reminder');
  assert.equal(detect('six', false, 10000), null);
});
