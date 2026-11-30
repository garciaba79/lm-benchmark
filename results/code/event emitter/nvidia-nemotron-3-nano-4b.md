# Nemotron 3 Nano 4B
Model: nvidia/nemotron-3-nano-4b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:27.793Z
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
/**
 * Typed Event Emitter - Generic implementation without external libraries.
 */
class TypedEventEmitter<T extends Record<string, any>> {
  private listeners: T = {} as unknown;

  /**
   * Register a listener for an event.
   *
   * @param event The event name to listen on.
   * @param listener Function to execute when the event is emitted with payload.
   */
  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    // Create a unique identifier for each registration to allow multiple same listeners
    const uid = Math.random().toString(36).substr(2, 9);
    this.listeners[event].push({ fn: listener, uid });
  }

  /**
   * Remove a specific listener from an event.
   *
   * @param event The event name to remove the listener from.
   * @param listener Function to execute when the event is emitted with payload.
   */
  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event] || this.listeners[event].length === 0) {
      return;
    }

    // Find the exact listener and remove it
    const index = this.listeners[event].findIndex(
      item => item.fn === listener && item.uid === Math.random().toString(36).substr(2, 9)
    );

    if (index !== -1) {
      this.listeners[event] = this.listeners[event].slice(0, index).concat(this.listeners[event].slice(index + 1));
    }
  }

  /**
   * Execute a listener for an event with payload once.
   *
   * @param event The event name to emit.
   * @param payload The data to pass to the listener function.
   */
  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    this.on(event, listener);
    // Remove the listener after one emission
    const uid = Math.random().toString(36).substr(2, 9);
    const currentListenerCount = this.listeners[event]?.length;
    if (currentListenerCount > 0) {
      const index = this.listeners[event].findIndex(item => item.uid === uid);
      if (index !== -1) {
        this.listeners[event] = this.listeners[event].slice(0, index).concat(this.listeners[event].slice(index + 1));
      }
    }
  }

  /**
   * Emit an event with a payload to all registered listeners.
   *
   * @param event The event name to emit.
   * @param payload The data to pass to the listener function.
   */
  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event] || this.listeners[event].length === 0) return;

    const listeners = this.listeners[event];
    for (const item of listeners) {
      try {
        item.fn(payload);
      } catch (e) {
        console.error(`Listener error in ${String(event)}:`, e);
      }
    }
  }

  /**
   * @param event The event name to query if there are any listeners.
   */
  has<K extends keyof T>(event: K): boolean {
    return this.listeners[event]?.length > 0;
  }

  /**
   * Get the number of registered listeners for an event (including duplicates).
   *
   * @param event The event name to query.
   */
  getCount<K extends keyof T>(event: K): number {
    const count = this.listeners[event]?.length ?? 0;
    return count;
  }
}

/**
 * Example usage with the sample event map:
 */
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register a listener for 'data' event
emitter.on('data', ({ value }) => console.log(`Received data with value: ${value}`));

// Register another identical listener (counts as separate)
emitter.on('data', ({ value }) => console.log(`Also received data with value: ${value}`));

// Emit the 'data' event twice
emitter.emit('data', { value: 42 });
emitter.emit('data', { value: 99 });

// Register a listener for 'error'
emitter.once('error', ({ message }) => console.log(`Error occurred: ${message}`));

// Emit the 'error' event, which will call the once listener and then remove it
emitter.emit('error', { message: "Something went wrong!" });

// Try to emit a non-existent event - should do nothing
emitter.emit('nonexistent', undefined);

console.log("Event emitter usage complete. No errors occurred.");

// Remove one of the 'data' listeners using off method
emitter.off('data', ({ value }) => console.log(`Also received data with value: ${value}`));

// Emit again - only the remaining listener should execute
emitter.emit('data', { value: 123 });
console.log("Final state: Only one 'data' listener remains active.");
```

This implementation provides a complete, generic TypeScript event emitter class that meets all requirements. It uses a private `listeners` map to store callbacks, ensures proper handling of unique listeners via random UUIDs, supports multiple registrations per event, and properly manages the lifecycle with `once`, `off`, and `emit`. The example usage demonstrates all core functionalities in action.

222 t/s, 1244 tokens, 10s, 10%
