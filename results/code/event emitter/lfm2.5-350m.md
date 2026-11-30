# LFM2.5 350M
Model: lfm2.5-350m
Test: Typed Event Emitter
Created: 2026-11-30T13:49:28.366Z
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

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<E extends Events> {
  private listeners: Map<keyof E, (payload: E))[];

  on<K extends keyof E>(event: K, listener: (payload: E))>: void {
    this.listeners.set(event, listener);
  }

  off<K extends keyof E>(event: K, listener: (payload: E)))>(): void {
    if (!this.listeners.hasEvent(event)) return;
    const existingListener = this.listeners.get(event);
    if (existingListener) {
      existingListener();
    }
  }

  once<K extends keyof E>(event: K, listener: (payload: E)))>(): void {
    if (!this.onceEventEvent(event)) return;
    const firstOccurrence = this.onceEventEvent.call(this);
    this.listeners.set(event, listener);
  }

  emit<K extends keyof E>(event: K, payload: E): void {
    this.on(event, (payload))();
  }

  once(): void;
}

// Example usage
const emitter = new TypedEventEmitter<string>();

function hello() {
  console.log("Hello");
}

function greeting() {
  console.log("Greetings");
}

emitter.on("data", greeting); // Register the first listener
emitter.off("data", hello);   // Remove the first listener, no effect
emitter.once("data", greeting); // Regenerate and remove second listener
emitter.emit("done");             // Emit after first handler

```

841 t/s, 394 tokens, 1s, 5%
