import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutUnavailableMessage } from '../src/features/fees/model/fee-format.js';
test('checkout unavailability explains test workspace, incomplete setup and network errors', () => {
  assert.match(checkoutUnavailableMessage({reason:'TEST_DATABASE_REQUIRED'}),/separate test workspace/);
  assert.match(checkoutUnavailableMessage({reason:'TEST_CONFIG_REQUIRED'}),/setup is incomplete/);
  assert.match(checkoutUnavailableMessage({reason:'UNREACHABLE'}),/refreshing/);
  assert.match(checkoutUnavailableMessage(null),/Checking/);
  assert.match(checkoutUnavailableMessage({reason:'unknown'}),/Checkout unavailable/);
  assert.match(checkoutUnavailableMessage({reason:'constructor'}),/Checkout unavailable/);
});
