# Qwen2.5 Coder 1.5B Instruct
Model: qwen2.5-coder-1.5b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:49:47.013Z
Exported from: LM Studio (via test script)
Context 8K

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

/**
 * A generic event emitter class.
 */
export class TypedEventEmitter<K extends keyof any> {
  private listeners: Map<K, ((payload: any) => void)[]> = new Map();

  /**
   * Registers a listener for an event.
   * @param event The name of the event to listen for.
   * @param listener The function to call when the event is emitted.
   */
  on(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  /**
   * Removes a listener for an event.
   * @param event The name of the event to remove the listener from.
   * @param listener The function to remove.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      return;
    }
    this.listeners.get(event)!.forEach((l, index) => {
      if (l === listener) {
        this.listeners.get(event)!.splice(index, 1);
      }
    });
  }

  /**
   * Registers a one-time listener for an event.
   * @param event The name of the event to listen for.
   * @param listener The function to call when the event is emitted.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, (...args) => {
      listener(...args);
      this.off(event, listener);
    });
  }

  /**
   * Emits an event with a payload.
   * @param event The name of the event to emit.
   * @param payload The payload to send with the event.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    if (!this.listeners.has(event)) {
      return;
    }
    this.listeners.get(event)!.forEach(listener => listener(payload));
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.once('error', (payload) => console.error(`Error occurred: ${payload.message}`));

emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

emitter.off('data', (payload) => console.log(`Data received: ${payload.value}`));
```

This TypeScript class `TypedEventEmitter` is designed to handle generic event emitters with a clear and concise API. It uses a map to store listeners for each event, ensuring that listeners are only called once when an event is emitted. The example usage demonstrates how to register listeners, emit events, and remove listeners as needed.

285 t/s, 640 tokens, 2s, 12%
