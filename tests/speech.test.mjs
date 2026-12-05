import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listen, speechUnavailable } from '../app/speech.mjs';

test('does not start speech recognition when local mode cannot be enabled', () => {
  let started = false;
  class RecognitionWithoutLocalMode {
    get processLocally() { return false; }
    set processLocally(enabled) {}
    start() { started = true; }
  }

  assert.throws(() => listen(RecognitionWithoutLocalMode, {}), { message: speechUnavailable });
  assert.equal(started, false);
});
