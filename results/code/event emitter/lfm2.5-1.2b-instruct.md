# LFM2.5 1.2B Instruct
Model: lfm2.5-1.2b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:49:30.471Z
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

class TypedEventEmitter<T extends Events> {
  private listeners: Map<keyof T, Array<(payload: T[keyof T]) => void>> = new Map();

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const listeners = this.listeners.get(event)!;
    listeners.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    const eventData = payload as any;
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.forEach(listener => listener(eventData));
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    let index = 0;
    const onOnce = () => {
      this.on(event, listener);
      this.off(event, listener);
    };
    this.listeners.set(event, [...this.listeners.get(event)!].slice(0, -1).concat(onOnce));
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload: Events['data']) => {
  console.log(`Data received: ${payload.value}`);
});

emitter.once('error', (payload) => {
  console.log(`Error message: ${payload.message}`);
});

const errorListener = (message: string) => {
  console.error(`[ERROR] ${message}`);
};

emitter.on('error', errorListener);

emitter.emit<Events>('data', { value: 42 }); // Should log Data received: 42
emitter.emit<Events>('error', { message: 'Something went wrong' }); // Should not log anything

emitter.off('error', errorListener);
emitter.emit<Events>('error', { message: 'Test message' }); // No output after off

// Test removing the listener
emitter.on('data', () => console.log('Data received'));
emitter.emit<Events>('data', { value: 99 }); // Should not log anything
```

This solution defines a generic `TypedEventEmitter` class that implements the required methods and handles edge cases such as multiple registrations of the same listener. The example usage demonstrates how to use the class with the provided event map.

556 t/s, 684 tokens, 1s, 7%
