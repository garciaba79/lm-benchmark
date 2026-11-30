# Mamba Codestral 7B v0.1
Model: mamba-codestral-7b-v0.1
Test: Typed Event Emitter
Created: 2026-11-30T13:54:01.367Z
Exported from: LM Studio (via test script)
Context 32K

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
    data: { value: number };
    error: { message: string };
    done: void;
};

class TypedEventEmitter<Events extends Record<string, any>> {
    private listeners: { [K in keyof Events]?: ((payload: Events[K]) => void)[] } = {};

    on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(listener);
    }

    off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.listeners[event]) return;
        const index = this.listeners[event].indexOf(listener);
        if (index !== -1) {
            this.listeners[event].splice(index, 1);
        }
    }

    once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        const onceWrapper = (payload: Events[K]) => {
            this.off(event, onceWrapper);
            listener(payload);
        };
        this.on(event, onceWrapper);
    }

    emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        if (!this.listeners[event]) return;
        for (const listener of this.listeners[event]) {
            listener(payload);
        }
    }
}

// Example usage:
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', data => console.log(`Received data: ${JSON.stringify(data)}`));
emitter.once('error', error => console.log(`Received error: ${JSON.stringify(error)}`));
emitter.emit('data', { value: 42 });
emitter.off('done', () => console.log('Done event removed'));
```

147 t/s, 495 tokens, 4s, 3%
