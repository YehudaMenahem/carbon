/**
 * Copyright IBM Corp. 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, it, jest } from '@jest/globals';
import {
  createShadowSafeDownshiftEnvironment,
  getDownshiftEnvironment,
} from '../getDownshiftEnvironment';

describe('getDownshiftEnvironment', () => {
  it('returns a stable environment with document and Node', () => {
    const first = getDownshiftEnvironment();
    const second = getDownshiftEnvironment();

    expect(first).toBeDefined();
    expect(first).toBe(second);
    expect(first?.document).toBe(document);
    expect(first?.Node).toBe(Node);
  });

  it('remaps event.target to composedPath()[0] for window listeners', () => {
    const environment = createShadowSafeDownshiftEnvironment();
    const listener = jest.fn();

    environment.addEventListener('mouseup', listener);

    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const realTarget = document.createElement('button');
    shadowRoot.appendChild(realTarget);

    realTarget.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, composed: true })
    );

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as Event;
    expect(event.target).toBe(realTarget);

    environment.removeEventListener('mouseup', listener);
    document.body.removeChild(host);
  });

  it('leaves event.target unchanged in the light DOM', () => {
    const environment = createShadowSafeDownshiftEnvironment();
    const listener = jest.fn();

    environment.addEventListener('mouseup', listener);

    const button = document.createElement('button');
    document.body.appendChild(button);
    button.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, composed: true })
    );

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as Event;
    expect(event.target).toBe(button);

    environment.removeEventListener('mouseup', listener);
    document.body.removeChild(button);
  });

  it('removes the patched listener', () => {
    const environment = createShadowSafeDownshiftEnvironment();
    const listener = jest.fn();

    environment.addEventListener('mouseup', listener);
    environment.removeEventListener('mouseup', listener);

    const button = document.createElement('button');
    document.body.appendChild(button);
    button.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, composed: true })
    );

    expect(listener).not.toHaveBeenCalled();
    document.body.removeChild(button);
  });

  it('reads getters on the proxied event without Illegal invocation', () => {
    const environment = createShadowSafeDownshiftEnvironment();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const realTarget = document.createElement('button');
    shadowRoot.appendChild(realTarget);

    const mouseEvent = new MouseEvent('mouseup', {
      bubbles: true,
      composed: true,
    });
    // Mirrors browser WebIDL brand checks: getters throw if `this` is not the
    // underlying Event (e.g. when Reflect.get uses the Proxy as receiver).
    Object.defineProperty(mouseEvent, 'brandCheck', {
      configurable: true,
      get(this: Event) {
        if (this !== mouseEvent) {
          throw new TypeError('Illegal invocation');
        }
        return 'ok';
      },
    });

    const listener = jest.fn((event: Event) => {
      expect(event.target).toBe(realTarget);
      expect(event.type).toBe('mouseup');
      expect(event.bubbles).toBe(true);
      expect(() => {
        return (event as Event & { brandCheck: string }).brandCheck;
      }).not.toThrow();
      expect((event as Event & { brandCheck: string }).brandCheck).toBe('ok');
    });

    environment.addEventListener('mouseup', listener);
    realTarget.dispatchEvent(mouseEvent);

    expect(listener).toHaveBeenCalledTimes(1);

    environment.removeEventListener('mouseup', listener);
    document.body.removeChild(host);
  });
});
