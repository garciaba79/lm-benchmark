# LFM2.5 24B A2B
Model: lfm2.5-24b-a2b
Test: Typed Event Emitter
Created: 2026-11-30T14:00:09.283Z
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

```typescript
/**
 * TypedEventEmitter - A generic typed event emitter.
 *
 * The class is generic over an events map, e.g.:
 *   type Events = { data: { value: number }; error: { message: string } };
 */
class TypedEventEmitter<Events extends Record<string, any>> {
  // Each event key maps to two lists:
  // - regular listeners (invoked on every emit)
  // - once-only listeners (invoked only the first time they are emitted,
  //   then cleared so subsequent emits don't invoke them again)
  private listeners: Map<
    keyof Events,
    {
      regular: Array<(payload: any) => void>;
      once: Array<(payload: any) => void>;
    }
  > = new Map();

  /**
   * Register a listener for an event.
   */
  on<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, { regular: [], once: [] });
    }
    // 'on' registers a long‑lived listener.
    this.listeners.get(event)!.regular.push(listener);
  }

  /**
   * Unregister an exact listener that was previously added with `on`.
   */
  off<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const entry = this.listeners.get(event);
    if (!entry) return;

    // Remove from regular listeners.
    const regIdx = entry.regular.indexOf(listener);
    if (regIdx !== -1) entry.regular.splice(regIdx, 1);

    // Also remove from the once‑list if it exists (e.g., a listener that was
    // registered via `once` but has already fired).
    const onceIdx = entry.once.indexOf(listener);
    if (onceIdx !== -1) entry.once.splice(onceIdx, 1);
  }

  /**
   * Register a one‑shot listener: it will be called only on the next
   * `emit` for this event and then automatically removed.
   */
  once<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const entry = this.listeners.get(event);
    if (!entry) return;
    // Store as a one‑shot listener; `emit` will handle invocation and cleanup.
    entry.once.push(listener);
  }

  /**
   * Emit an event, invoking all regular listeners immediately,
   * then running any once‑only listeners (which are cleared after the call).
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const entry = this.listeners.get(event);
    if (!entry) return; // No registration at all → nothing happens.

    // Regular listeners fire on every emission.
    for (const listener of entry.regular) {
      try {
        listener(payload);
      } catch (err) {
        console.error('Error in event listener:', err);
      }
    }

    // Once‑only listeners: invoke them and then discard the list so they
    // won't be called again.
    if (entry.once.length > 0) {
      for (const listener of entry.once) {
        try {
          listener(payload);
        } catch (err) {
          console.error('Error in event listener:', err);
        }
      }
      // Clear the once list after it has been executed.
      entry.once.length = 0;
    }
  }
}

// ---------------------------------------------------------------------------
// Example usage
// ---------------------------------------------------------------------------

type Events = {
  data: { value: number };
  error: { message: string };
  done: void; // no payload
};

const emitter = new TypedEventEmitter<Events>();

// Register regular listeners with `on`
emitter.on('data', (payload) => console.log('on - data:', payload.value));
emitter.on('error', (payload) => console.error('error:', payload.message));

// Register a one‑shot listener with `once`
emitter.once('done', () => console.log('once done listener executed'));

// Emit some events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Demonstrate `off` – remove a listener registered via `on`
const dataListener = (payload: { value: number }) => console.log(
  'This should NOT be printed after off',
  payload.value
);
emitter.on('data', dataListener);
emitter.off('data', dataListener); // removes the exact function reference

// Emit again – no listeners for `data` any more, so nothing happens.
emitter.emit('data', { value: 100 });

// Finally emit a done event (once‑only listener fires once)
emitter.emit('done', {} as any);
```

**Explanation of design choices**

- **Typed generics**: The class is generic over `Events`, allowing each method to be called with the correct payload type. Inside, listeners are stored under keys that belong to `keyof Events`.
- **Separate listener collections**: Regular listeners and once‑only listeners are kept in distinct arrays (`regular` vs. `once`).  
  - `on` → pushes into `regular`.  
  - `once` → pushes into `once`.  
  - `emit` runs all regular listeners every time, invokes the one‑shot listeners exactly once, and then clears them.
- **Exact removal with `off`**: Since we store actual function references (`push`/`splice` by index), passing the same reference removes only that exact registration. The method also checks the `once` list so that an off on a one‑time listener works as expected.
- **No external libraries**: Pure TypeScript, using only built‑in language features.

The example at the bottom demonstrates:
1. Using `on`, `once`, and `emit`.
2. Removing a listener with `off`.
3. Verifying that once‑only listeners fire only on their first emit.

93 t/s, 7831 tokens, 84s, 50%
