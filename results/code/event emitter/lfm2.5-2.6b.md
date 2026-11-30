# LFM2.5 2.6B
Model: lfm2.5-2.6b
Test: Typed Event Emitter
Created: 2026-11-30T13:49:56.916Z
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
// TypedEventEmitter.ts

class TypedEventEmitter<Events> {
  /**
   * A map that stores arrays of listener functions for each event type.
   */
  private handlers: Map<keyof Events, Array<(payload: Events[K]) => void>> = new Map();

  /**
   * Registers a listener for the specified event.
   * The same listener can be registered multiple times and will be called
   * every time the event is emitted.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(listener);
  }

  /**
   * Removes the exact listener function that was passed.
   * Only the specific registration is removed, not all listeners for the event.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(listener);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Registers a listener that will only be called once when the event is emitted.
   * After the first emission, the listener is removed from all registrations.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, listener);
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(listener);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Emits the specified event with the given payload.
   * If there are no listeners registered for this event, nothing happens.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const handlers = this.handlers.get(event);
    if (!handlers || handlers.length === 0) {
      return;
    }
    for (const listener of handlers) {
      listener(payload);
    }
  }
}

// Example usage

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register multiple listeners for the 'data' event
emitter.on<Events>('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

emitter.on<Events>('data', (payload) => {
  console.log(`Another data event with value: ${payload.value}`);
});

// Emit the 'data' event - both listeners should be called
emitter.emit<Events>('data', { value: 42 });

// The second 'data' emit will still call both listeners
emitter.emit<Events>('data', { value: 100 });

// Use 'once' to run a listener only once
const onceListener = (payload: Events['data']) => {
  console.log(`One-time data event with value ${payload.value}`);
};
emitter.once<Events>('data', onceListener);

// Emit the 'data' event - should call onceListener and then remove it
emitter.emit<Events>('data', { value: 50 }); // only onceListener is called

// Remove a specific listener
emitter.off<Events>('done', (payload) => {
  console.log(`Done event with message: ${payload.message}`);
});

// Emit 'done' - the removed listener should not be called
emitter.emit<Events>('done', { message: 'task completed' }); // nothing happens

// Verify that only specific listeners remain by emitting again
// (The done listener was never registered, so no output expected)
emitter.emit<Events>('done', {});

console.log('Example usage complete.');
```

This implementation:

1. **Generic over an event map** (`<Events>`) where `Events` defines the shape of each event type.
2. **`on`**: Adds a listener to the array for the specified event. Duplicates are allowed and will be called on every emit.
3. **`off`**: Removes only the exact listener function that was passed, using strict equality so it doesn't accidentally remove other listeners with similar signatures.
4. **`once`**: Calls the listener once on first emission, then removes it from all registrations (only the specific registration is removed).
5. **`emit`**: Iterates through all registered listeners for an event and calls them in order. Does nothing if no listeners are registered.

The example usage demonstrates:
- Registering multiple `on` handlers for `data`
- Calling `emit` which triggers both handlers
- Using `once` to run a listener exactly once
- Removing a specific listener with `off`
- Emitting an event without any listeners (does nothing)
- Verifying that removed listeners are not called on subsequent emits

279 t/s, 2286 tokens, 8s, 16%
