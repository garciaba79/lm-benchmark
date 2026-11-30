# Qwen3.6 35B A3B
Model: qwen/qwen3.6-35b-a3b
Test: Typed Event Emitter
Created: 2026-11-30T14:05:25.603Z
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

// Sample event map for demonstration
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

// Generic event map type
type EventMap = Record<string, unknown>;

// Internal listener representation
type ListenerEntry<Payload> = {
  listener: (payload: Payload) => void;
  once: boolean;
};

class TypedEventEmitter<Events extends EventMap> {
  private listeners: {
    [K in keyof Events]?: ListenerEntry<Events[K]>[];
  } = {};

  on<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push({ listener, once: false });
  }

  off<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const eventListeners = this.listeners[event];
    if (!eventListeners) return;

    // Remove only the exact listener function, regardless of once flag
    const index = eventListeners.findIndex(
      (entry) => entry.listener === listener
    );
    if (index !== -1) {
      eventListeners.splice(index, 1);
    }
  }

  once<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push({ listener, once: true });
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners[event];
    if (!eventListeners || eventListeners.length === 0) return;

    // Collect listeners to call, filtering out any that were triggered by once and need removal
    const listenersToCall: ListenerEntry<Events[K]>[] = [];
    const indicesToRemove: number[] = [];

    for (let i = 0; i < eventListeners.length; i++) {
      const entry = eventListeners[i];
      if (entry.once) {
        // Mark for removal after calling
        indicesToRemove.push(i);
      }
      listenersToCall.push(entry);
    }

    // Call all listeners
    for (const entry of listenersToCall) {
      entry.listener(payload);
    }

    // Remove once listeners in reverse order to preserve indices
    for (let i = indicesToRemove.length - 1; i >= 0; i--) {
      eventListeners.splice(indicesToRemove[i], 1);
    }
  }
}

// --- Example Usage ---

// Create an instance typed with our Events map
const emitter = new TypedEventEmitter<Events>();

// Register an 'on' listener for 'data'
emitter.on("data", (payload) => {
  console.log("data listener:", payload);
});

// Register a 'once' listener for 'data'
emitter.once("data", (payload) => {
  console.log("once data listener:", payload);
});

// Register an 'on' listener for 'error'
emitter.on("error", (payload) => {
  console.log("error listener:", payload);
});

// Emit 'data' event - both on and once listeners should fire
console.log("Emitting data with value 42:");
emitter.emit("data", { value: 42 });

// Emit 'data' event again - only the 'on' listener should fire (once listener was removed)
console.log("\nEmitting data with value 99:");
emitter.emit("data", { value: 99 });

// Remove the 'on' listener for 'data'
emitter.off("data", (payload) => {
  console.log("data listener:", payload);
});

// Emit 'data' event again - no listeners should fire
console.log("\nEmitting data with value 7 after removing listener:");
emitter.emit("data", { value: 7 });

// Emit 'error' event
console.log("\nEmitting error:");
emitter.emit("error", { message: "Something went wrong" });

// Emit 'done' event (void payload)
console.log("\nEmitting done:");
emitter.emit("done", undefined);
```

42 t/s, 1003 tokens, 25s, 8%
