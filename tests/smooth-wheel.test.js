import assert from 'node:assert/strict'
import test from 'node:test'
import { wheelDistance } from '../src/hooks/smoothWheel.js'

const wheel = { cancelable: true, deltaMode: 0, deltaY: 120, deltaX: 0 }

test('wheel easing preserves direction and distance for discrete steps', () => {
  for (const deltaY of [-360, -120, -100, 100, 120, 200]) {
    assert.equal(wheelDistance({ ...wheel, deltaY }), deltaY)
  }
  assert.equal(wheelDistance({ ...wheel, deltaMode: 1, deltaY: -3 }), -120)
})

test('precise gestures, shortcuts and already handled events stay native', () => {
  for (const change of [
    { deltaY: 2.75 }, { deltaY: -47 }, { deltaY: 118 }, { deltaX: 3 }, { deltaMode: 2 },
    { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true },
    { defaultPrevented: true }, { cancelable: false },
  ]) {
    assert.equal(wheelDistance({ ...wheel, ...change }), 0)
  }
})
