# GPT-OSS 20B
Model: openai/gpt-oss-20b
Test: Typed Event Emitter
Created: 2026-11-30T13:58:27.262Z
Exported from: LM Studio (via test script)
Context 16K

> #### 💬 User

# Typed Event Emitter

Implement a generic TypeScript class called `TypedEventEmitter`.

## Requirements
- The class should be generic over an event map, for example:
  ```ts
  type Events = {
    data: { value: number };
    error: { message: string };
    done: void;
  };
  ```
- Provide these methods:
  - `on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void`
  - `off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void`
  - `once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void`
  - `emit<K extends keyof Events>(event: K, payload: Events[K]): void`
- `once` must call the listener only the first time the event is emitted, then remove it.
- `off` must remove only the exact listener function that was passed.
- Emitting an event with no listeners should do nothing.
- The same listener can be registered more than once; each registration is independent.
- Do not use any external libraries.
- Include a few lines of example usage at the bottom that show `on`, `once`, `emit`, and `off` working with the sample event map above.

## Deliverables
Produce one complete TypeScript file (for example `TypedEventEmitter.ts`) that contains the class and the example usage.

> #### 🤖 Assistant

```ts
/* TypedEventEmitter.ts */

/**
 * A type‑safe event emitter.
 *
 * The generic parameter `E` is a mapping from event names to the payload
 * types that listeners receive when that event is emitted.
 */
export class TypedEventEmitter<E extends Record<string, any>> {
  /* Map of event name → array of listener descriptors. */
  private readonly _listeners = new Map<keyof E, Array<{ original: Function; handler: (payload: any) => void }>>();

  /**
   * Register a listener for the given event.
   */
  on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    list.push({ original: listener, handler: listener as any });
  }

  /**
   * Remove **one** registration of the supplied listener for the given event.
   *
   * If the same function was registered multiple times, only the first match
   * is removed. Subsequent registrations remain.
   */
  off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    for (let i = 0; i < list.length; i++) {
      if (list[i].original === listener) {
        list.splice(i, 1);
        break;
      }
    }
  }

  /**
   * Register a one‑shot listener. The listener is invoked the first time
   * the event is emitted and then automatically removed.
   */
  once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    const wrapper = ((payload: any) => {
      // Invoke the original listener
      listener(payload);
      // Remove *this* registration
      for (let i = 0; i < list.length; i++) {
        if (list[i].handler === wrapper && list[i].original === listener) {
          list.splice(i, 1);
          break;
        }
      }
    }) as any;

    list.push({ original: listener, handler: wrapper });
  }

  /**
   * Emit an event with the supplied payload.
   *
   * If there are no listeners for this event nothing happens.
   */
  emit<K extends keyof E>(event: K, payload: E[K]): void {
    const list = this._getList(event);
    // Make a shallow copy so that modifications during emission
    // (e.g. calling `off` or a once‑listener) don't affect iteration.
    for (const { handler } of [...list]) {
      handler(payload);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Helper methods                                                    */
  /* ------------------------------------------------------------------ */

  /** Retrieve the listener array for an event, creating it if necessary. */
  private _getList<K extends keyof E>(event: K): Array<{ original: Function; handler: (payload: any) => void }> {
    let list = this._listeners.get(event);
    if (!list) {
      list = [];
      this._listeners.set(event, list);
    }
    return list;
  }
}

/* ------------------------------------------------------------------ */
/* Example usage                                                     */
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

function onData(payload: { value: number }) {
  console.log('data:', payload.value);
}
emitter.on('data', onData);

emitter.once('error', err => console.log('once error:', err.message));

emitter.emit('data', { value: 42 });      // → data: 42
emitter.emit('error', { message: 'oops' }); // → once error: oops
emitter.emit('error', { message: 'again' }); // no output (listener removed)

emitter.off('data', onData);
emitter.emit('data', { value: 99 });      // nothing, listener was removed

// The 'done' event carries no payload:
emitter.on('done', () => console.log('finished'));
emitter.emit('done');                     // → finished
```

This file contains a fully‑typed `TypedEventEmitter` class that satisfies all the requested requirements and demonstrates its usage with a sample event map.

107 t/s, 1346 tokens, 13s, 11%
