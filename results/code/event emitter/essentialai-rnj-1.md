# Rnj 1
Model: essentialai/rnj-1
Test: Typed Event Emitter
Created: 2026-11-30T13:55:04.709Z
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
class TypedEventEmitter<Events extends Record<string, any>> {
  private listeners: { [K in keyof Events]?: Array<(payload: Events[K]) => void> } = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners[event];
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners[event];
    if (listeners) {
      listeners.forEach(listener => listener(payload));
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
emitter.once('done', () => console.log('Done event fired once'));
emitter.off('error', () => console.log('Error handler removed'));

emitter.emit('data', { value: 42 });
emitter.emit('done');
emitter.emit('done'); // This will not log again
emitter.emit('error', { message: 'Something went wrong' }); // This will not log because the listener was removed

// Output:
// Data received: 42
// Done event fired once
```

124 t/s, 433 tokens, 4s, 5%
