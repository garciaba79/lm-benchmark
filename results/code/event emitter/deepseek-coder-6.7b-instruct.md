# Deepseek Coder 6.7B Instruct
Model: deepseek-coder-6.7b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:54:28.627Z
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

Here is a possible implementation of your requirements in TypeScript:

```typescript
type Events = {
    data: { value: number };
    error: { message: string };
    done: void;
};

class TypedEventEmitter<T extends Record<string, any>> {
    private eventListeners: { [K in keyof T]?: Array<(payload: T[K]) => void> } = {};
    
    on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.eventListeners[event]) this.eventListeners[event] = [];
        
        this.eventListeners[event].push(listener);
    }
    
    off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.eventListeners[event]) return;
        
        this.eventListeners[event] = this.eventListeners[event].filter((l) => l !== listener);
    }
    
    once<K extends keyof Events>(event: K, listener: (payload: T[K]) => void): void {
        const wrappedListener = ((...args: any[]) => {
            this.off(event, wrappedListener);
            
            return listener(...args);
        });
        
        this.on(event, wrappedListener as (payload: T[K]) => void);
    }
    
    emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        if (!this.eventListeners[event]) return;
        
        this.eventListeners[event].forEach((listener) => listener(payload));
    }
}
```
Example usage:

```typescript
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', ({ value }) => console.log("Data event received", value));
emitter.once('error', ({ message }) => console.error(message));
emitter.emit('data', {value: 10}); // logs "Data event received 10" to the console
emitter.emit('error', {message: 'An error occurred'}); // logs an error with the message "An error occurred"
emitter.off('data', ({ value }) => console.log("Data event received", value)); // no more log for data events
```

135 t/s, 579 tokens, 5s, 6%
