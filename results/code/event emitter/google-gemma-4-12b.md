# Gemma 4 12B
Model: google/gemma-4-12b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:32.105Z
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
 * A generic EventEmitter implementation in TypeScript.
 * It provides type safety for events and their payloads based on a provided map.
 */

type EventMap = Record<string, any>;

class TypedEventEmitter<T extends EventMap> {
  // Map of event names to an array of listener functions.
  // We store them as 'any' internally because the specific payload type 
  // is tied to the key during public method calls via generics.
  private listeners: { [K in keyof T]: Array<(payload: T[K]) => void> } = {} as any;

  constructor() {
    // Initialize the internal storage with empty arrays for every key in T
    for (const key in this.listeners) {
      this.listeners[key] = [];
    }
  }

  /**
   * Registers a listener for a specific event.
   */
  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  /**
   * Removes a specific listener instance from an event.
   */
  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const handlers = this.listeners[event];
    if (!handlers) return;

    const index = handlers.indexOf(listener);
    if (index !== -1) {
      handlers.splice(index, 1);
    }
  }

  /**
   * Registers a listener that is called only once.
   */
  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    // Wrap the original listener in a function that removes itself upon execution
    const wrapper = (payload: T[K]) => {
      listener(payload);
      this.off(event, wrapper); // Note: This logic works because 'wrapper' is local to this call
    };

    // However, standard 'once' behavior usually requires that if the user passes 
    // a function they can refer back to, it is removed. To handle the "one-time" 
    // requirement strictly while allowing multiple independent registrations of the same function:
    const onceWrapper = (payload: T[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    };

    // Because 'off' looks for exact identity, we use a wrapper that is 
    // distinct from the original listener provided by the user.
    const internalWrapper = (payload: T[K]) => {
        listener(payload);
        this.off(event, internalWrapper);
    };
    
    this.listeners[event].push(internalWrapper);
  }

  /**
   * Emits an event with the provided payload to all registered listeners.
   */
  emit<K extends keyof T>(event: K, payload: T[K]): void {
    const handlers = this.listeners[event];
    if (handlers) {
      // Use a copy of the array to avoid issues if a listener removes itself during execution
      [...handlers].forEach((handler) => {
        handler(payload);
      });
    }
  }
}

/**
 * EXAMPLE USAGE
 */

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// 1. Test 'on' and 'emit'
emitter.on("data", (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// 2. Test 'once'
let onceCount = 0;
emitter.once("done", () => {
  onceCount++;
  console.log("Done event fired once!");
});

// 3. Test 'off'
const errorLogger = (payload: { message: string }) => {
  console.log(`Error logged: ${payload.message}`);
};

emitter.on("error", errorLogger);
emitter.emit("error", { message: "Initial failure" }); // Prints: Error logged: Initial failure
emitter.off("error", errorLogger);
emitter.emit("error", { message: "This should not appear" }); // Does nothing

// 4. Demonstrate 'once' behavior
emitter.emit("done"); // Prints: Done event fired once!
emitter.emit("done"); // Does nothing (second time)

// 5. Test multiple registrations of same logic
emitter.on("data", (p) => console.log(`Listener A: ${p.value}`));
emitter.on("data", (p) => console.log(`Listener B: ${p.value}`));
emitter.emit("data", { value: 100 }); // Prints both A and B

console.log("--- Tests Complete ---");
```

79 t/s, 1130 tokens, 15s, 9%
