# Nvidia NVIDIA Nemotron Nano 9B v2
Model: nvidia_nvidia-nemotron-nano-9b-v2
Test: Typed Event Emitter
Created: 2026-11-30T13:55:58.197Z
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
class TypedEventEmitter<Events> {
  private onceListeners: { [K in keyof Events]: Array<(payload: Events[K]) => void> };
  private regularListeners: { [K in keyof Events]: Array<(payload: Events[K]) => void> };

  constructor() {
    this.onceListeners = {};
    this.regularListeners = {};
  }

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.regularListeners[event]) {
      this.regularListeners[event] = [];
    }
    this.regularListeners[event].push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (this.onceListeners[event]) {
      this.onceListeners[event] = this.onceListeners[event].filter(l => l !== listener);
    }
    if (this.regularListeners[event]) {
      this.regularListeners[event] = this.regularListeners[event].filter(l => l !== listener);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.onceListeners[event]) {
      this.onceListeners[event] = [];
    }
    this.onceListeners[event].push(listener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    // Process once listeners
    const onceList = this.onceListeners[event] || [];
    for (const listener of onceList) {
      listener(payload);
    }
    this.onceListeners[event] = []; // Clear after processing

    // Process regular listeners
    const regularList = this.regularListeners[event] || [];
    for (const listener of regularList) {
      listener(payload);
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<{
  data: { value: number };
  error: { message: string };
  done: void;
}>();

// Register listeners
emitter.on('data', (payload) => {
  console.log('Data received:', payload.value);
});

emitter.once('error', (payload) => {
  console.log('Error occurred:', payload.message);
});

emitter.on('done', () => {
  console.log('Done event emitted');
});

// Emit events
emitter.emit('data', { value: 42 }); // Should log data
emitter.emit('error', { message: 'Oops' }); // Should log error once
emitter.emit('error', { message: 'Again' }); // Should not log
emitter.emit('done'); // Should log done

// Remove specific listener
emitter.off('error', (payload) => {
  console.log('Error occurred:', payload.message);
});

emitter.emit('error', { message: 'After off' }); // Should not log
```

102 t/s, 3873 tokens, 39s, 26%
