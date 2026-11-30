# Qwen2.5 Coder 32B Instruct
Model: qwen2.5-coder-32b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T14:04:49.055Z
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
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<EventsMap> {
  private listeners: { [K in keyof EventsMap]?: Array<(payload: EventsMap[K]) => void> } = {};

  on<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const listenersArray = this.listeners[event];
    if (listenersArray) {
      const index = listenersArray.indexOf(listener);
      if (index !== -1) {
        listenersArray.splice(index, 1);
      }
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const wrappedListener = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    const listenersArray = this.listeners[event];
    if (listenersArray) {
      listenersArray.forEach(listener => listener(payload));
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => console.log(`Received data: ${payload.value}`));
emitter.once('done', () => console.log('Process is done'));

emitter.emit('data', { value: 42 }); // Output: Received data: 42
emitter.emit('done');               // Output: Process is done

const errorListener = (err) => console.error(`Error: ${err.message}`);
emitter.on('error', errorListener);
emitter.emit('error', { message: 'Something went wrong' }); // Output: Error: Something went wrong

emitter.off('data', () => console.log(`Received data: ${payload.value}`)); // No effect, listener not matched
emitter.off('error', errorListener); // Removes the specific error listener
emitter.emit('error', { message: 'Another error' }); // No output, listener was removed

emitter.emit('done');               // No output, once listener was already called and removed
```

This TypeScript file defines a `TypedEventEmitter` class that manages event listeners with type safety. It includes methods to add (`on`, `once`), remove (`off`), and trigger (`emit`) events, adhering to the specified requirements and demonstrating usage with example code.

6 t/s, 587 tokens, 106s, 6%
