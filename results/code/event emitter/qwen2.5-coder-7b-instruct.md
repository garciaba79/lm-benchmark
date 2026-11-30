# Qwen2.5 Coder 7B Instruct
Model: qwen2.5-coder-7b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:53:55.000Z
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
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<Events> {
  private listeners: Partial<{ [K in keyof Events]: Array<(payload: Events[K]) => void> }> = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const index = this.listeners[event]?.indexOf(listener);
    if (index !== undefined && index >= 0) {
      this.listeners[event]?.splice(index, 1);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]): void => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.listeners[event]?.forEach(listener => listener(payload));
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => {
  console.log(`Data received with value: ${payload.value}`);
});

emitter.once('error', (payload) => {
  console.error(`Error occurred with message: ${payload.message}`);
});

emitter.emit('data', { value: 42 });
// Output: Data received with value: 42

emitter.emit('error', { message: 'Something went wrong' });
// Output: Error occurred with message: Something went wrong

emitter.emit('done');
```

This TypeScript class `TypedEventEmitter` is designed to handle events based on a provided event map. It includes methods for registering listeners (`on`), removing listeners (`off`), and emitting events (`emit`). The `once` method ensures that the listener is called only once before being removed automatically. Example usage demonstrates how these methods can be used with a sample event map.

141 t/s, 470 tokens, 3s, 5%
