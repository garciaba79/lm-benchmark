# Qwen3.5 4B
Model: qwen3.5-4b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:37.382Z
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
// TypedEventEmitter.ts

/**
 * A generic TypeScript class for handling typed events with strict typing.
 */
export class TypedEventEmitter<Events> {
  private listeners: Map<string, Set<(payload: any) => void>> = new Map();

  /**
   * Register a listener for an event.
   * @param event - The name of the event to listen to.
   * @param listener - The callback function to execute when the event is emitted.
   */
  public on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(listener);
  }

  /**
   * Remove a specific listener from an event.
   * @param event - The name of the event to remove the listener from.
   * @param listener - The callback function to remove.
   */
  public off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners.get(event);

    if (!listeners) return;

    listeners.delete(listener);

    // Clean up empty sets
    if (listeners.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * Register a listener that is automatically removed after being called once.
   * @param event - The name of the event to listen to.
   * @param listener - The callback function to execute when the event is emitted.
   */
  public once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, (...args) => {
      try {
        listener(...args);
      } finally {
        this.off(event, listener);
      }
    });
  }

  /**
   * Emit an event with the given payload to all registered listeners.
   * @param event - The name of the event to emit.
   * @param payload - The data to pass to the listeners.
   */
  public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners.get(event);

    if (!listeners) return;

    // Create a copy of the listener set to avoid modifying it while iterating
    const listenerArray = Array.from(listeners.values());
    
    for (const listener of listenerArray) {
      try {
        listener(payload);
      } catch (error) {
        console.error(`Error in event listener for "${event}"`, error);
      }
    }
  }

  /**
   * Get the number of listeners registered for a specific event.
   * @param event - The name of the event to check.
   */
  public getListenerCount<K extends keyof Events>(event: K): number {
    const listeners = this.listeners.get(event);
    return listeners ? listeners.size : 0;
  }

  /**
   * Get all events for which there are at least one listener registered.
   */
  public getEventsWithListeners(): string[] {
    return Array.from(this.listeners.keys());
  }
}

// Example usage
const eventMap = {
  data: { value: number },
  error: { message: string },
  done: void,
};

type Events = typeof eventMap;

const emitter = new TypedEventEmitter<Events>();

// Register a listener for the 'data' event
emitter.on('data', (payload) => {
  console.log(`Received data with value: ${payload.value}`);
});

// Register a one-time listener for the 'error' event
emitter.once('error', (payload) => {
  console.error(`An error occurred: ${payload.message}`);
});

// Emit an event with no listeners - should do nothing
console.log("Emitting data without listeners...");
emitter.emit('data', { value: 42 });

// Register another listener for 'done'
const doneListener = (payload) => {
  console.log(`Task completed!`);
};
emitter.on('done', doneListener);

// Emit the 'error' event
console.log("Emitting error...");
emitter.emit('error', { message: "Something went wrong!" });

// Emit the 'done' event
console.log("Emitting done...");
emitter.emit('done', undefined as unknown as void);

// Remove a specific listener
const customListener = (payload) => {
  console.log(`Custom handler for data: ${payload.value}`);
};
emitter.on('data', customListener);

console.log("Removing custom listener...");
emitter.off('data', customListener);

// Emit 'data' again - should only show the first registered listener
console.log("Emitting data after removing custom listener...");
emitter.emit('data', { value: 100 });

// Check how many listeners are registered for each event
console.log(`Listeners for 'data': ${emitter.getListenerCount('data')}`);
console.log(`Listeners for 'error': ${emitter.getListenerCount('error')}`);
console.log(`Listeners for 'done': ${emitter.getListenerCount('done')}`);

// Get all events with listeners
const activeEvents = emitter.getEventsWithListeners();
console.log(`Active events: ${activeEvents.join(', ')}`);
```

173 t/s, 1210 tokens, 7s, 10%
