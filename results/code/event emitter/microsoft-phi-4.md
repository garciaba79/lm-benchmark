# Phi 4
Model: microsoft/phi-4
Test: Typed Event Emitter
Created: 2026-11-30T13:58:09.442Z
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

Below is a complete implementation of the `TypedEventEmitter` class in TypeScript, following the requirements specified:

```typescript
type ListenerMap<T> = {
  [K in keyof T]?: Array<(payload: T[K]) => void>;
};

class TypedEventEmitter<T> {
  private listeners: ListenerMap<T>;

  constructor() {
    this.listeners = {} as ListenerMap<T>;
  }

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) return;

    const index = this.listeners[event].indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const onceWrapper = ((payload: T[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    }) as (payload: T[K]) => void;

    this.on(event, onceWrapper);
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event]) return;

    for (const listener of this.listeners[event] || []) {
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

function onData(payload: { value: number }) {
  console.log(`Data received with value: ${payload.value}`);
}

function onError(payload: { message: string }) {
  console.error(`Error occurred: ${payload.message}`);
}

function onDone() {
  console.log('Operation done.');
}

emitter.on('data', onData);
emitter.on('error', onError);
emitter.once('done', onDone);

emitter.emit('data', { value: 42 }); // Logs: Data received with value: 42
emitter.emit('error', { message: 'Something went wrong' }); // Logs: Error occurred: Something went wrong

// Emit 'done' twice, but listener should only be called once
emitter.emit('done'); // Logs: Operation done.
emitter.emit('done'); // No output for the second emit

// Remove onData and test again
emitter.off('data', onData);
emitter.emit('data', { value: 100 }); // No output since listener was removed
```

### Explanation:
- **Listener Management**: The class uses a map (`listeners`) to keep track of listeners for each event type. Each event maps to an array of functions.
- **Methods**:
  - `on`: Adds a listener function to the specified event.
  - `off`: Removes a specific listener function from the specified event.
  - `once`: Wraps the listener in another function that automatically removes itself after being called once, then registers it with `on`.
  - `emit`: Calls all registered listeners for an event with the provided payload.
- **Edge Cases**:
  - If no listeners are registered for an event, emitting that event does nothing.
  - The same listener can be added multiple times; each instance is handled independently.
  
This implementation fulfills the requirements using TypeScript's generic and type system features to ensure type safety.

76 t/s, 745 tokens, 10s, 7%
