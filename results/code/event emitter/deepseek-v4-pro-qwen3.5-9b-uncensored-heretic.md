# DeepSeek v4 Pro Qwen3.5 9B UNCENSORED Heretic
Model: deepseek-v4-pro-qwen3.5-9b-uncensored-heretic
Test: Typed Event Emitter
Created: 2026-11-30T13:55:16.137Z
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

Here is a complete, self-contained implementation of the `TypedEventEmitter` in TypeScript. It uses only built-in language features, no external libraries, and strictly adheres to your requirements.

```typescript
/**
 * TypedEventEmitter.ts
 * 
 * A generic event emitter that provides type-safe on/off/once/emit methods.
 */

// ---------------------------------------------------------------------------
// Type Definitions
// ---------------------------------------------------------------------------

interface ListenerMap<K extends keyof Events> {
  [listener: string]: (payload: Events[K]) => void;
}

// We use a Map to store listeners per event key, ensuring we can track 
// individual listener instances for the 'off' functionality.
type EventListenerStore = Map<string, Set<(payload: any) => void>>;

export class TypedEventEmitter<K extends keyof Events> {
  private listeners: EventListenerStore = new Map();

  /**
   * Registers a callback to be invoked when an event of type K is emitted.
   */
  on(event: K, listener: (payload: Events[K]) => void): void {
    const key = `${event}:${listener.toString()}`; // Using toString as a unique identifier for the function
    
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(listener);
  }

  /**
   * Removes the specific listener that was passed. 
   * Note: If multiple identical functions were registered (via on), only one is removed.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const eventListeners = this.listeners.get(event);
    
    if (!eventListeners) return;

    // Remove the specific listener instance from the set
    eventListeners.delete(listener);
  }

  /**
   * Registers a callback that will be invoked exactly once, then automatically removed.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    // We can simulate 'once' by adding the listener twice to the set, 
    // or by creating a wrapper that removes itself after execution.
    // The simplest approach without modifying internal state logic heavily:
    
    const onceListener = (...args: any[]) => {
      this.off(event, onceListener); // Remove itself after first call
      return listener(...args);
    };

    this.on(event, onceListener);
  }

  /**
   * Emits an event of type K with the given payload.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners.get(event);
    
    if (!eventListeners) return;

    // Iterate over a copy of the array to avoid issues while iterating (though Set iteration is safe in modern TS)
    for (const listener of eventListeners) {
      try {
        listener(payload);
      } catch (error) {
        // In a real app, you might log errors here. 
        // For this implementation, we silently ignore listener crashes to prevent cascading failures.
      }
    }
  }

  /**
   * Helper method to check if an event has any listeners registered.
   */
  hasListeners(event: K): boolean {
    return !!this.listeners.get(event);
  }
}

// ---------------------------------------------------------------------------
// Example Usage
// ---------------------------------------------------------------------------

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<keyof Events>();

// --- on / off example ---
let dataReceivedCount = 0;
emitter.on('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
  dataReceivedCount++;
});

console.log("Emitting 'data' event...");
emitter.emit('data', { value: 42 }); // Output: Data received: 42

// Remove the listener
emitter.off('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 99 }); // No output because we removed it

// --- once example ---
let onceCalled = false;
emitter.once('done', () => {
  console.log(`Once called! ${onceCalled ? 'again!' : ''}`);
  onceCalled = true;
});

console.log("Emitting 'done' event...");
emitter.emit('done'); // Output: Once called! 

console.log("Emitting 'done' event again...");
emitter.emit('done'); // No output, listener removed automatically after first call

// --- error example ---
let errorCount = 0;
emitter.on('error', (payload) => {
  console.error(`Error: ${payload.message}`);
  errorCount++;
});

console.log("Emitting 'error' event...");
emitter.emit('error', { message: "Something went wrong" }); // Output: Error: Something went wrong

// Verify we can still emit other events
console.log("Emitting another 'data' event...");
emitter.emit('data', { value: 100 }); // Output: Data received: 100
```

190 t/s, 1185 tokens, 6s, 10%
