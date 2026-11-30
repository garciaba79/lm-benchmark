# Qwen3.8 27B
Model: qwen/qwen3.8-27b
Test: Typed Event Emitter
Created: 2026-11-30T14:01:25.143Z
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
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<Events extends Record<string, any>> {
  private listeners: Map<keyof Events, Array<(payload: any) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    let list = this.listeners.get(event);
    if (!list) {
      list = [];
      this.listeners.set(event, list);
    }
    list.push(listener as (payload: any) => void);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const target = listener as (payload: any) => void;
    const index = list.indexOf(target);
    if (index !== -1) {
      list.splice(index, 1);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrapper = ((payload: Events[K]) => {
      this.off(event, wrapper as (payload: Events[K]) => void);
      listener(payload);
    }) as (payload: Events[K]) => void;
    this.on(event, wrapper);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const list = this.listeners.get(event);
    if (!list || list.length === 0) return;
    // Iterate over a copy to handle removals during emission
    const snapshot = [...list];
    for (const listener of snapshot) {
      listener(payload);
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload: { value: number }) => {
  console.log('Received data:', payload.value);
});

emitter.once('error', (payload: { message: string }) => {
  console.log('Error (once):', payload.message);
});

emitter.on('done', () => {
  console.log('Done!');
});

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('data', { value: 100 });
emitter.emit('error', { message: 'Something went wrong' });
emitter.emit('error', { message: 'Another error' }); // once listener should not fire
emitter.emit('done', undefined);

// Remove a listener
const dataListener = (payload: { value: number }) => {
  console.log('This should not print:', payload.value);
};
emitter.on('data', dataListener);
emitter.off('data', dataListener);
emitter.emit('data', { value: 999 }); // dataListener should not fire
```

19 t/s, 678 tokens, 36s, 6%
