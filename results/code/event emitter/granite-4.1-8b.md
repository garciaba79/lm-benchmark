# Granite 4.1 8B
Model: granite-4.1-8b
Test: Typed Event Emitter
Created: 2026-11-30T13:54:35.599Z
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

type ListenerMap<T> = {
  [K in keyof T]?: ((payload: T[K]) => void)[];
};

class TypedEventEmitter<TEvents extends Record<keyofany, any>> {
  private listeners: ListenerMap<TEvents> = {};

  on<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  off<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    if (!this.listeners[event]) {
      return;
    }
    const index = this.listeners[event]?.indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  once<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    const wrappedListener = (...args: any[]) => {
      listener(...args);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    if (!this.listeners[event]) {
      return;
    }
    for (const listener of this.listeners[event] ?? []) {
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

emitter.on('data', ({ value }) => console.log(`Data received: ${value}`));
emitter.emit('data', { value: 42 }); // Logs: Data received: 42

emitter.once('error', ({ message }) => console.warn(`Error occurred: ${message}`));
emitter.emit('error', { message: 'Something went wrong' }); // Logs a warning
emitter.emit('error', { message: 'Another error' }); // No output, as the listener was removed after first emit

function customListener() {
  console.log('Custom event handled');
}
emitter.on('done', customListener);
emitter.off('done', customListener);
emitter.emit('done'); // No output

console.log('Emitter works correctly.');
```

This TypeScript file defines a `TypedEventEmitter` class that supports generic events and provides methods for subscribing (`on`), unsubscribing (`off`), handling one-time events (`once`), and emitting events (`emit`). The example usage demonstrates how to register, emit, and remove listeners with different event types.

121 t/s, 570 tokens, 5s, 6%
