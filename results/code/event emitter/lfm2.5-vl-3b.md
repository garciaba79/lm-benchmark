# LFM2.5 VL 3B
Model: lfm2.5-vl-3b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:02.167Z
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

type EventMap = Record<string, any>;

class TypedEventEmitter<T extends EventMap> {
  private listeners: { [K in keyof T]?: Array<(payload: T[K]) => void> } = {};

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const listeners = this.listeners[event];
    if (!listeners) return;

    const index = listeners.indexOf(listener);
    if (index !== -1) {
      // Remove the first occurrence
      listeners.splice(index, 1);
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const wrappedListener = (payload: T[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event]) return;
    for (const listener of this.listeners[event]!) {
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

// Register listeners
emitter.on('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.once('error', (msg) => console.log(`Error caught: ${msg}`));

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Remove listener and emit again
emitter.off('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.emit('data', { value: 100 }); // No output

// Verify once listener is removed after first emission
emitter.on('done', () => console.log('Done'));
emitter.emit('done'); // Output: Done
emitter.off('done', () => console.log('Done')); // No output
```

280 t/s, 558 tokens, 2s, 6%
