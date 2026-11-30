# LFM2.5 1.2B Thinking
Model: lfm2.5-1.2b-thinking
Test: Typed Event Emitter
Created: 2026-11-30T13:49:43.571Z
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
type Events = {
  data: number;
  error?: string;
  done: () => void;
};

class TypedEventEmitter<T extends Record<string, any>> {
  private listeners: Record<KeyOfEvents, any[]>;

  constructor<K extends keyof T>(events: Events) {
    this.listeners = {};
    for (const eventType of events.keys()) {
      this.listeners[eventType] = [];
    }
  }

  private _listenersForKey: any[];

  private addListener(K: K, listener: () => void): void {
    if (!this.listeners[K]) {
      this.listeners[K] = [];
    }
    this.listeners[K].push(listener);
  }

  private removeListener(K: KeyOfEvents => void): void {
    const listeners = this._listenersForKey[K];
    if (listeners) {
      listeners.pop();
    }
  }

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.addListener(event, listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.removeListener(K);
  }

  once<K extends keyof Events>(event: K, listener: () => void): void {
    if (!this._listenersForKey[event].length) {
      this.addListener(event, listener);
    } else {
      this.removeListener(K);
    }
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const events = Events[event];
    if (!events) return;
    events.push(payload);
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();
emitter.on('data', (value: number): void);
emitter.on('error', (msg: string) => console.log(`Error: ${msg}`));
emitter.emit('data', 42);
emitter.once('done', () => console.log('done'));
emitter.off('data');
emitter.emit('data', 55); // No output expected
emitter.on('error', (msg: string) => console.log(`New error: ${msg}`));
```

497 t/s, 5920 tokens, 12s, 39%
