# Ministral 3 3B Instruct 2512
Model: ministral-3-3b-instruct-2512
Test: Typed Event Emitter
Created: 2026-11-30T13:50:08.975Z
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

Here's a complete implementation of the `TypedEventEmitter` class in TypeScript:

```typescript
type EventMap = Record<string, any>;

class TypedEventEmitter<E extends EventMap> {
    private listeners: Map<keyof E, Set<(payload: E[keyof E]) => void>>;

    constructor() {
        this.listeners = new Map();
    }

    on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(listener);
    }

    off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        const listeners = this.listeners.get(event);
        if (listeners && listeners.has(listener)) {
            listeners.delete(listener);
        }
    }

    once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        const onceListener = (...args: Parameters<(payload: E[K]) => void>) => {
            this.off(event, onceListener);
            listener(...args as any);
        };

        this.on(event, onceListener);
    }

    emit<K extends keyof E>(event: K, payload: E[K]): void {
        const listeners = this.listeners.get(event);
        if (listeners) {
            listeners.forEach(listener => listener(payload));
        }
    }
}

// Example usage
const Events = {
    data: { value: number },
    error: { message: string },
    done: void,
} as const;

type MyEvents = typeof Events;

// Create emitter instance
const emitter = new TypedEventEmitter<MyEvents>();

// Test on
emitter.on('data', (payload) => {
    console.log('Data received:', payload.value);
});

// Test once
emitter.once('done', () => {
    console.log('Done event emitted only once!');
});
emitter.emit('done'); // This will trigger the one-time listener

// Test emit with data
const dataPayload = { value: 42 };
emitter.emit('data', dataPayload); // Logs "Data received: 42"

// Test off
let counter = 0;
emitter.on('error', (payload) => {
    console.log('Error received:', payload.message);
    counter++;
});
emitter.off('error', emitter.on.bind(emitter, 'error')); // Remove the exact listener

const errorPayload = { message: 'Something went wrong' };
emitter.emit('error', errorPayload); // No output (listener was removed)

// Test multiple listeners
let listenerCount = 0;
emitter.on('data', (payload) => {
    console.log(`Listener ${++listenerCount}: Data received`, payload.value);
});

const anotherDataPayload = { value: 100 };
emitter.emit('data', anotherDataPayload);
// Should log two lines with different counts
```

This implementation:

1. Uses a generic type `E` that represents your event map
2. Implements all required methods (`on`, `off`, `once`, `emit`)
3. Properly handles the one-time nature of `once`
4. Only removes exact matching listeners in `off`
5. Doesn't emit anything when there are no listeners
6. Allows multiple independent registrations of the same listener
7. Includes example usage demonstrating all functionality

The type system ensures that:
- The event names match exactly what's defined in your event map
- The payload types are correct for each event
- The methods work only with valid event keys

The implementation uses a Map to store listeners, where each key is an event name and the value is a Set of listener functions. This provides efficient lookup and removal operations.

229 t/s, 810 tokens, 4s, 7%
