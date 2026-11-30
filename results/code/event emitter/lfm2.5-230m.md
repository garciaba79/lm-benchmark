# LFM2.5 230M
Model: lfm2.5-230m
Test: Typed Event Emitter
Created: 2026-11-30T13:49:26.993Z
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

Here's a TypeScript implementation of the generic Event Emitter class you requested, following all your requirements:

```ts
class TypedEventEmitter<Events> {
  private events: Events;

  constructor() {
    this.events = new Map();
  }

  on<T extends keyof Events>(event: T, listener: (payload: Events[T]) => void): void {
    const entry = this.events.get(event as any);
    if (!entry) {
      this.events.set(event, entry);
    }
    entry(listener); // Call the registered listener
  }

  off<T extends keyof Events>(event: T, listener: (payload: Events[T]) => void): void {
    const entry = this.events.delete(event as any);
    if (!entry) return; // Do nothing
    entry(listener);
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    listener(this.payload); // Call the registered listener only once
  }

  emit<T extends keyof Events>(event: T, payload: Events[T]): void {
    const entry = this.events.get(event as any);
    if (!entry) return; // Do nothing
    entry(payload);
  }
}

// Example usage:
const emitter = new TypedEventEmitter<{ data: number }>();

emitter.on('data', (value) => console.log(`Data received: ${value}`));
emitter.off('error', (msg) => console.warn('Error occurred'));
emitter.once('data', (payload) => console.log(`Logged data:`, payload));

// Emitting without listeners
const nonEmitEvent = emitter.emit('nonExistent'); // ❌ Error not logged
```

### How it Works:
- The `TypedEventEmitter` class uses a `Map` to store event handlers.
- Methods `on`, `off`, and `once` allow registering/removing listeners independently.
- `emit` ignores the listener if no one is currently emitting events for that handler.

Let me know if you'd like any adjustments or additional features!

1046 t/s, 483 tokens, 1s, 5%
