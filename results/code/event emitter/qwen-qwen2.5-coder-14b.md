# Qwen2.5 Coder 14B
Model: qwen/qwen2.5-coder-14b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:42.802Z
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
  private listeners: { [K in keyof Events]?: ((payload: Events[K]) => void)[] } = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      this.listeners[event] = eventListeners.filter(l => l !== listener);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const onceListener = (payload: Events[K]): void => {
      listener(payload);
      this.off(event, onceListener);
    };
    this.on(event, onceListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      for (const listener of eventListeners) {
        listener(payload);
      }
    }
  }
}

// Example usage

type MyEvents = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<MyEvents>();

emitter.on('data', ({ value }) => {
  console.log(`Received data: ${value}`);
});

emitter.once('done', () => {
  console.log('Done event received once');
});

emitter.emit('data', { value: 42 }); // Output: Received data: 42
emitter.emit('done');              // Output: Done event received once
emitter.emit('done');              // No output, since 'done' was emitted once

emitter.off('data', ({ value }) => {
  console.log(`Received data: ${value}`);
});

emitter.emit('data', { value: 100 }); // No output, since the listener was removed
```

This TypeScript file defines a `TypedEventEmitter` class that is generic over an event map. It provides methods for adding and removing listeners (`on`, `off`), adding a single-use listener (`once`), and emitting events (`emit`). The example usage demonstrates how to use these methods with a sample event map.

74 t/s, 521 tokens, 7s, 5%
