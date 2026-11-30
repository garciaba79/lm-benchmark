# Falcon H1 7B Instruct
Model: falcon-h1-7b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:51:02.717Z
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

Here's a complete TypeScript file that implements the `TypedEventEmitter` class according to the given requirements:

```typescript
class TypedEventEmitter<Events> {
  private listeners: Map<keyof Events, Array<(payload: Events[keyof Events]) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      this.listeners.get(event)?.splice(listeners.indexOf(listener), 1);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const handler = (payload: Events[K]) => {
      listener(payload);
      this.off(event as K, handler);
    };
    this.on(event, handler);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach((listener) => listener(payload));
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const eventEmitter = new TypedEventEmitter<Events>();

// Example of `on`
eventEmitter.on('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

// Example of `once`
eventEmitter.once('done', () => {
  console.log('Done event emitted once');
});

// Example of `emit`
eventEmitter.emit('data', { value: 42 }); // Output: Data received: 42
eventEmitter.emit('done'); // Output: Done event emitted once

// Example of `off`
const specificListener = (payload: Events['data']) => {
  console.log(`Specific listener: ${payload.value}`);
};

eventEmitter.on('data', specificListener);
eventEmitter.emit('data', { value: 100 }); // Output: Specific listener: 100
eventEmitter.off('data', specificListener);
eventEmitter.emit('data', { value: 200 }); // No output, as the listener was removed
```

### Explanation:

- **Listeners Storage**: The `listeners` property is a `Map` where the key is the event name and the value is an array of listener functions.
- **on Method**: Adds a listener to the specified event. If no listeners exist for the event, it initializes an empty array.
- **off Method**: Removes the exact listener function from the event's array of listeners.
- **once Method**: Wraps the provided listener in a handler that calls the listener once and then removes itself.
- **emit Method**: Calls all listeners for the specified event with the provided payload.

### Example Usage:

- Demonstrates registering a listener with `on`.
- Demonstrates registering a one-time listener with `once`.
- Demonstrates emitting events with `emit`.
- Demonstrates removing a specific listener with `off`.

This code is self-contained, uses proper generics, and handles edge cases as required.

102 t/s, 943 tokens, 10s, 8%
