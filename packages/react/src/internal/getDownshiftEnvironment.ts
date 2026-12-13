/**
 * Copyright IBM Corp. 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Environment } from 'downshift';
import { canUseDOM } from './environment';

type Listener = EventListenerOrEventListenerObject;

/**
 * Returns an event whose `target` is the real node under the pointer.
 *
 * Inside a shadow root, listeners on `window` see a retargeted
 * `event.target` (the shadow host). Downshift uses `event.target` for
 * outside-click detection, so without this remap it treats menu clicks as
 * outside and closes before the item is selected. `composedPath()[0]` is the
 * original target in both shadow and light DOM.
 */
function getEventWithComposedTarget(event: Event): Event {
  const realTarget =
    typeof event.composedPath === 'function'
      ? (event.composedPath()[0] ?? event.target)
      : event.target;

  if (realTarget === event.target) {
    return event;
  }

  return new Proxy(event, {
    get(target, property) {
      if (property === 'target') {
        return realTarget;
      }
      // Use the underlying event as receiver so native WebIDL getters
      // (type, bubbles, etc.) are not invoked with the Proxy as `this`.
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function createShadowSafeDownshiftEnvironment(
  win: Window & typeof globalThis = window
): Environment {
  const patchedListeners = new WeakMap<Listener, EventListener>();

  return {
    document: win.document,
    Node: win.Node,
    addEventListener(type, listener, options) {
      if (listener == null) {
        return;
      }

      let patched = patchedListeners.get(listener);
      if (!patched) {
        patched = (event: Event) => {
          const eventWithRealTarget = getEventWithComposedTarget(event);
          if (typeof listener === 'function') {
            listener.call(win, eventWithRealTarget);
          } else {
            listener.handleEvent(eventWithRealTarget);
          }
        };
        patchedListeners.set(listener, patched);
      }

      win.addEventListener(type, patched, options);
    },
    removeEventListener(type, listener, options) {
      if (listener == null) {
        return;
      }
      const patched = patchedListeners.get(listener);
      win.removeEventListener(type, patched ?? listener, options);
    },
  };
}

let cachedEnvironment: Environment | undefined;

/**
 * Downshift `environment` that keeps outside-click detection working when
 * Carbon components are rendered inside a shadow root. Safe to use in the
 * light DOM as well (`composedPath()[0]` matches `event.target` there).
 *
 * Returns `undefined` during SSR so Downshift can skip DOM listeners.
 */
export function getDownshiftEnvironment(): Environment | undefined {
  if (!canUseDOM) {
    return undefined;
  }
  if (!cachedEnvironment) {
    cachedEnvironment = createShadowSafeDownshiftEnvironment();
  }
  return cachedEnvironment;
}

export { createShadowSafeDownshiftEnvironment };
