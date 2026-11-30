# LFM2.5 8B A1B
Model: lfm2.5-8b-a1b
Test: Typed Event Emitter
Created: 2026-11-30T13:54:47.011Z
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
// TypedEventEmitter.ts

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

/**
 * Generic event emitter that only allows callbacks typed to the keys of an provided map.
 */
class TypedEventEmitter<T extends Record<string, any>> {
  /** internal storage mapping each key to a Set of listener functions */
  private readonly listeners = new Map<keyof T, Set<Function>>();

  /**
   * Register a listener for a specific event type.
   * @param event The event name (key from the Events map)
   * @param listener Function that receives the typed payload
   */
  on<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
  }

  /**
   * Unregister a specific listener for a given event.
   * Removes only the exact function passed to `on`.
   */
  off<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;

    // Remove by reference identity – works even with multiple identical listeners.
    for (const fn of set) {
      if (fn === listener) {
        set.delete(fn);
        break;
      }
    }

    if (set.size === 0) this.listeners.delete(event);
  }

  /**
   * Register a listener that runs only the first time the event is emitted.
   */
  once<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;

    // Wrapper that tracks whether the payload has already been fired.
    let emitted = false;
    const wrapper = (payload: T[K]): void => {
      if (!emitted) {
        listener(payload);
        emitted = true;
      }
    };
    set.add(wrapper);
  }

  /**
   * Emit a value for the given event type.
   */
  emit<K extends keyof T>(
    event: K,
    payload: T[K],
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    set.forEach(fn => fn(payload));
  }
}

/* -------------------------------------------------
   Example usage demonstrating on / once / emit / off
--------------------------------------------------- */
if (module.exports) {
  // Sample event map as described in the requirements.
  const events: Events = {
    data: { value: number },
    error: { message: string },
    done: () => {},
  };

  const emitter = new TypedEventEmitter<Events>();

  // Register multiple listeners for `data` and `error`.
  emitter.on('data', (payload) =>
    console.log('Data payload:', payload.value);
  emitter.on('error', (msg) => console.error('Error:', msg.message));

  // once: runs only the first time; subsequent calls do nothing.
  emitter.once('done', () => console.log('First time done'));

  // emit events
  emitter.emit('data', { value: 42 });
  emitter.emit('error', { message: 'Something went wrong' });

  // The `done` event should fire once, then be silent.
  emitter.emit('done');
  emitter.emit('done'); // no output

  // off removes the exact listener that was passed to on/once.
  const customListener = (msg) => console.log('Custom:', msg);
  emitter.on('error', customListener);
  emitter.off('error', customListener); // remove it
  emitter.emit('error', { message: 'still there' }); // nothing printed
}
```

375 t/s, 3110 tokens, 9s, 21%
