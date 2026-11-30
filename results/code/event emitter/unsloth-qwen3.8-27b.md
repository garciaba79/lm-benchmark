# Qwen3.8 27B UD
Model: unsloth/qwen3.8-27b
Test: Typed Event Emitter
Created: 2026-11-30T14:02:32.583Z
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
 * TypedEventEmitter - A generic, type-safe event emitter.
 */
class TypedEventEmitter<Events extends Record<string | symbol, any>> {
  private listeners: Map<keyof Events, Array<(payload: any) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  /**
   * Register a listener for the given event.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const list = this.listeners.get(event)!;
    // Store the listener as a generic function to avoid type issues internally
    list.push(listener as (payload: any) => void);
  }

  /**
   * Remove a specific listener for the given event.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const idx = list.indexOf(listener as (payload: any) => void);
    if (idx !== -1) {
      list.splice(idx, 1);
    }
  }

  /**
   * Register a listener that will be called only once for the given event.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const self = this;
    const wrapper = function (this: any, payload: any) {
      // Remove the wrapper before calling the original listener
      self.off(event, wrapper as unknown as (payload: Events[K]) => void);
      (listener as (payload: any) => void)(payload);
    };
    this.on(event, wrapper as unknown as (payload: Events[K]) => void);
  }

  /**
   * Emit an event with the given payload.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const list = this.listeners.get(event);
    if (!list || list.length === 0) return;
    // Copy the array to avoid issues if listeners modify the list during emission
    const snapshot = [...list];
    for (const listener of snapshot) {
      (listener as (payload: any) => void)(payload);
    }
  }
}

// Example usage with the sample event map
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register a persistent listener for 'data' events
emitter.on('data', (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// Register a one-time listener for 'error' events
emitter.once('error', (payload) => {
  console.log(`First error only: ${payload.message}`);
});

// Emit a data event - should trigger the 'data' listener
emitter.emit('data', { value: 42 });

// Emit an error event - should trigger the once listener
emitter.emit('error', { message: "Something went wrong" });

// Emit another error event - the once listener should NOT be triggered again
emitter.emit('error', { message: "Another error" });

// Register a listener for 'done' and then remove it before emitting
const doneListener = (payload: void) => {
  console.log("Done!");
};
emitter.on('done', doneListener);
emitter.off('done', doneListener); // Remove the listener

// Emit 'done' - should do nothing since the listener was removed
emitter.emit('done');

console.log("--- All examples completed ---");
```

15 t/s, 850 tokens, 59s, 8%
