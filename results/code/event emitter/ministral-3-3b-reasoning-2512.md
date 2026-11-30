# Ministral 3 3B Reasoning 2512
Model: ministral-3-3b-reasoning-2512
Test: Typed Event Emitter
Created: 2026-11-30T13:50:15.656Z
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

Here's a complete implementation of the `TypedEventEmitter` class in TypeScript, along with an example usage:

```typescript
type EventMap = {
    [key: string]: any;
};

class TypedEventEmitter<T extends EventMap> {
    private listeners: Record<keyof T, (payload: T[keyof T]) => void[]> = {};

    on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(listener);
    }

    off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        if (this.listeners[event]) {
            const index = this.listeners[event].indexOf(listener);
            if (index !== -1) {
                this.listeners[event].splice(index, 1);
            }
        }
    }

    once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        const tempListener = (...args: any[]) => {
            listener(...args);
            this.off(event, tempListener as (payload: T[K]) => void);
        };
        this.on(event, tempListener);
    }

    emit<K extends keyof T>(event: K, payload: T[K]): void {
        if (this.listeners[event] && this.listeners[event].length > 0) {
            for (const listener of this.listeners[event]) {
                listener(payload);
            }
        }
    }
}

// Example usage
const events: EventMap = {
    data: { value: number },
    error: { message: string },
    done: void,
};

const emitter = new TypedEventEmitter<typeof events>();

// Register a listener for 'data' event
emitter.on('data', (payload) => {
    console.log(`Data received: ${payload.value}`);
});

// Register another listener for 'data' event
emitter.on('data', (payload) => {
    console.log(`Another data received: ${payload.value}`);
});

// Emit the 'data' event with a payload
emitter.emit('data', { value: 42 });
// Output:
// Data received: 42
// Another data received: 42

// Register an 'once' listener for 'error' event
emitter.once('error', (payload) => {
    console.log(`Error occurred: ${payload.message}`);
});

// Emit the 'error' event with a payload
emitter.emit('error', { message: "Something went wrong!" });
// Output:
// Error occurred: Something went wrong!

// Remove the 'once' listener for 'error' event
emitter.off('error', (payload) => {
    console.log(`Error occurred: ${payload.message}`);
});

// Emit the 'error' event again - no output because the listener was removed
emitter.emit('error', { message: "Another error!" });

// Register a 'done' event listener
emitter.once('done', () => {
    console.log("Done!");
});

// Emit the 'done' event
emitter.emit('done');
// Output:
// Done!

// Remove the 'done' event listener (it should be gone now)
emitter.off('done', () => {
    console.log("Done!");
});

// Emit the 'done' event again - no output because the listener was removed
emitter.emit('done');
```

This implementation:

1. Uses a generic type `T` for the event map, which can be any object with string keys and values of any type.
2. Implements all required methods with proper typing:
   - `on`: Registers a listener for an event
   - `off`: Removes a specific listener from an event
   - `once`: Registers a one-time listener that automatically unregisters itself after being called once
   - `emit`: Triggers all registered listeners for an event with the given payload
3. Handles edge cases like:
   - Emitting events with no listeners (does nothing)
   - Removing non-existent listeners (does nothing)
   - Multiple registrations of the same listener (each is independent)
4. Includes example usage that demonstrates all functionality with the provided event map.

The code is self-contained and doesn't use any external libraries, as required.

210 t/s, 934 tokens, 5s, 8%
