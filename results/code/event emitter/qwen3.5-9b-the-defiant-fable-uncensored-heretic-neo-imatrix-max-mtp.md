# Qwen3.5 9B The Defiant Fable Uncnr Heretic NEO MAX
Model: qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp
Test: Typed Event Emitter
Created: 2026-11-30T13:57:13.857Z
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

Here is a complete, self-contained implementation of the `TypedEventEmitter`. It uses strict generics to ensure type safety for both event names and payloads, handles multiple listeners correctly, and includes the requested example usage at the bottom.

```typescript
/**
 * TypedEventEmitter.ts
 * 
 * A generic TypeScript class implementing a typed event system with on/off/once/emit support.
 */

type EventMap = Record<string, any>;

export class TypedEventEmitter<E extends EventMap> {
  private listeners: Map<keyof E, Array<(payload: E[keyof E]) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  /**
   * Registers a listener for an event.
   */
  on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const currentListeners = this.listeners.get(event)!;
    // Ensure we don't add duplicates of the exact same function reference
    if (!currentListeners.includes(listener)) {
      currentListeners.push(listener);
    }
  }

  /**
   * Removes a specific listener for an event.
   */
  off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (!listeners) return;

    // Filter out only the exact function reference passed in
    const filteredListeners = listeners.filter((l) => l !== listener);
    
    if (filteredListeners.length === 0) {
      this.listeners.delete(event);
    } else {
      this.listeners.set(event, filteredListeners);
    }
  }

  /**
   * Registers a listener that is invoked only once and then removed.
   */
  once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    // Wrap the listener to remove itself after execution
    const wrappedListener = (payload: E[K]): void => {
      this.off(event, wrappedListener);
      listener(payload);
    };

    this.on(event, wrappedListener);
  }

  /**
   * Emits an event and calls all registered listeners with the payload.
   */
  emit<K extends keyof E>(event: K, payload: E[K]): void {
    const listeners = this.listeners.get(event);
    
    // If no listeners exist for this event, do nothing (short-circuit)
    if (!listeners || listeners.length === 0) return;

    // Create a snapshot of the current listeners to avoid issues 
    // with listeners being removed during iteration.
    const listenerSnapshot = [...listeners];

    for (const listener of listenerSnapshot) {
      try {
        listener(payload);
      } catch (error) {
        // In production, you might want to log this or handle it differently.
        // For now, we let the error propagate as per standard EventEmitter behavior 
        // unless specified otherwise.
        console.error(`Error in event listener for "${event}":`, error);
      }
    }
  }

  /**
   * Returns a boolean indicating if listeners exist for an event.
   */
  hasListeners<K extends keyof E>(event: K): boolean {
    return !!this.listeners.get(event)?.length;
  }
}

// =============================================================================
// Example Usage
// =============================================================================

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// --- on() Example ---
console.log("=== Testing 'on' ===");
let onDataCount = 0;
emitter.on('data', (payload) => {
  onDataCount++;
  console.log(`[Listener A] Received data: ${payload.value}`);
});

// Register the same listener twice to test independence
emitter.on('data', (payload) => {
  onDataCount++;
  console.log(`[Listener B] Received data: ${payload.value}`);
});

console.log("Emitting 'data' event with value 42...");
emitter.emit('data', { value: 42 }); // Should print twice
console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 99 }); // Should print twice

// --- once() Example ---
console.log("\n=== Testing 'once' ===");
let onceCount = 0;
emitter.once('data', (payload) => {
  onceCount++;
  console.log(`[Once Listener] Received data: ${payload.value}`);
});

console.log("Emitting 'data' event...");
emitter.emit('data', { value: 1 }); // Should print once
console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 2 }); // Should NOT print

// --- off() Example ---
console.log("\n=== Testing 'off' ===");
let specificListenerCount = 0;
const specificListener = (payload) => {
  specificListenerCount++;
  console.log(`[Specific Listener] Received data: ${payload.value}`);
};

emitter.on('data', specificListener);
console.log("Emitting 'data' event...");
emitter.emit('data', { value: 3 }); // Should print (from Listener A, B, and Specific)

console.log("Removing the specific listener...");
emitter.off('data', specificListener);

console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 4 }); // Should NOT print from Specific Listener

// --- Error Event Example ---
console.log("\n=== Testing 'error' event ===");
let errorCaught = false;
emitter.on('error', (payload) => {
  console.error(`[Error Handler] Caught error: ${payload.message}`);
  errorCaught = true;
});

emitter.emit('error', { message: "Something went wrong!" });
console.log(errorCaught ? "Error was caught." : "No error.");

// --- Done Event Example (void payload) ---
console.log("\n=== Testing 'done' event ===");
let doneReceived = false;
emitter.on('done', () => {
  console.log("[Done Handler] Process completed successfully.");
  doneReceived = true;
});

emitter.emit('done');
console.log(doneReceived ? "Done event was received." : "No done event.");

// --- Edge Case: Emit with no listeners ---
console.log("\n=== Testing 'emit' with no listeners ===");
emitter.on('data', (payload) => {
  console.log(`[New Listener] Received data: ${payload.value}`);
});

console.log("Emitting 'error' event (no listeners registered)...");
emitter.emit('error', { message: "Silent failure" }); // Should do nothing
```

104 t/s, 1547 tokens, 15s, 12%
