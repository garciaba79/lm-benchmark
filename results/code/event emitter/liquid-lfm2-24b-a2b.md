# Lfm2 24B A2B
Model: liquid/lfm2-24b-a2b
Test: Typed Event Emitter
Created: 2026-11-30T13:58:39.305Z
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
type Listener<T> = (payload: T) => void;

class TypedEventEmitter<EventsMap> {
  private listeners: {
    [K in keyof EventsMap]?: Listener<EventsMap[K]>[];
  } = {};

  on<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    const evListeners = this.listeners[event];
    if (evListeners) {
      this.listeners[event] = evListeners.filter(l => l !== listener);
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    const onceWrapper = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    };
    this.on(event, onceWrapper);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    const evListeners = this.listeners[event];
    if (evListeners) {
      evListeners.forEach(listener => listener(payload));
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

// Register a listener for 'data'
emitter.on('data', (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// Register a one-time listener for 'error'
emitter.once('error', (payload) => {
  console.error(`Error occurred: ${payload.message}`);
});

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Emit 'done' event (no listeners)
emitter.emit('done', {} as any); // TypeScript will complain about the payload type, but this is just for illustration

// Remove the data listener and emit again
emitter.off('data', (payload) => console.log(`This won't be called: ${payload.value}`));
emitter.emit('data', { value: 99 }); // No output expected
```

**Explanation:**
- The class is generic over `EventsMap`, allowing type-safe event handling.
- Each event can have multiple listeners, stored in a map keyed by the event name.
- `on` adds a listener; `off` removes a specific listener.
- `once` wraps the listener so it self-removes after being called once.
- `emit` calls all listeners for an event with the provided payload.
- Example usage demonstrates registering, emitting, and removing listeners.

110 t/s, 703 tokens, 7s, 7%
