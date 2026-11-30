# Qwen3 Coder 30B
Model: qwen/qwen3-coder-30b
Test: Typed Event Emitter
Created: 2026-11-30T14:02:53.788Z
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

class TypedEventEmitter<EventsMap> {
  private listeners: Map<keyof EventsMap, Array<(payload: EventsMap[keyof EventsMap]) => void>> = new Map();

  on<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners.has(event)) {
      return;
    }
    const eventListeners = this.listeners.get(event)!;
    const index = eventListeners.indexOf(listener as (payload: EventsMap[keyof EventsMap]) => void);
    if (index !== -1) {
      eventListeners.splice(index, 1);
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const onceListener = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, onceListener as (payload: EventsMap[keyof EventsMap]) => void);
    };
    this.on(event, onceListener);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    if (!this.listeners.has(event)) {
      return;
    }
    // Create a copy of the listeners array to avoid issues if listeners are removed during emission
    const eventListeners = [...this.listeners.get(event)!];
    for (const listener of eventListeners) {
      listener(payload);
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

const dataHandler = (payload: { value: number }) => {
  console.log('Data received:', payload.value);
};

const errorHandler = (payload: { message: string }) => {
  console.log('Error occurred:', payload.message);
};

const doneHandler = () => {
  console.log('Operation completed');
};

// Register listeners
emitter.on('data', dataHandler);
emitter.on('error', errorHandler);
emitter.on('done', doneHandler);

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });
emitter.emit('done', undefined as void);

// Register a once listener
emitter.once('data', (payload) => {
  console.log('This will only be called once:', payload.value);
});

// Emit the same event twice - once handler should only trigger once
emitter.emit('data', { value: 100 });
emitter.emit('data', { value: 200 });

// Remove a listener
emitter.off('error', errorHandler);
emitter.emit('error', { message: 'This error will not be handled' });

console.log('Example completed');
```

50 t/s, 642 tokens, 13s, 6%
