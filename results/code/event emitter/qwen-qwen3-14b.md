# Qwen3 14B
Model: qwen/qwen3-14b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:55.781Z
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
// TypedEventEmitter.ts

type EventsMap = {
  [key: string]: any;
};

/**
 * A generic typed event emitter.
 */
class TypedEventEmitter<Events extends EventsMap> {
  private listeners: { [K in keyof Events]?: Array<(payload: Events[K]) => void> } = {};

  /**
   * Register a listener for an event.
   * @param event - The name of the event to listen for.
   * @param listener - The function to be called when the event is emitted.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  /**
   * Remove a specific listener for an event.
   * @param event - The name of the event to remove the listener from.
   * @param listener - The function to be removed.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) return;

    const index = this.listeners[event].indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  /**
   * Register a one-time listener for an event. The listener is automatically removed after the first call.
   * @param event - The name of the event to listen for.
   * @param listener - The function to be called once when the event is emitted.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]) => {
      this.off(event, wrappedListener);
      listener(payload);
    };
    this.on(event, wrappedListener);
  }

  /**
   * Emit an event with a payload.
   * @param event - The name of the event to emit.
   * @param payload - The data to be passed to the listeners.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    if (!this.listeners[event]) return;

    for (const listener of this.listeners[event]) {
      listener(payload);
    }
  }
}

// Example usage
(() => {
  type Events = {
    data: { value: number };
    error: { message: string };
    done: void;
  };

  const emitter = new TypedEventEmitter<Events>();

  // Register a listener for the 'data' event
  emitter.on('data', (payload) => {
    console.log('Received data:', payload.value);
  });

  // Register a one-time listener for the 'error' event
  emitter.once('error', (payload) => {
    console.error('Received error:', payload.message);
  });

  // Emit events
  emitter.emit('data', { value: 42 });
  emitter.emit('error', { message: 'Something went wrong!' });
  emitter.emit('done', undefined); // No listener for this event

  // Remove the 'data' listener
  emitter.off('data', (payload) => {
    console.log('Received data:', payload.value);
  });

  // Emit again - no listener should be called
  emitter.emit('data', { value: 100 });
})();
```

74 t/s, 709 tokens, 10s, 7%
