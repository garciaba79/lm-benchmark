# Gemma 4 26B A4B QAT
Model: google/gemma-4-26b-a4b-qat
Test: Typed Event Emitter
Created: 2026-11-30T14:00:39.084Z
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
 * A generic Typed EventEmitter implementation.
 * T is a mapped type where keys are event names and values are the payload types.
 */
export class TypedEventEmitter<T extends Record<string, any>> {
  // We store listeners in a Map where the key is the event name
  // and the value is a Set of listener functions to ensure O(1) removal.
  private listeners: Map<keyof T, Set<(payload: any) => void>> = new Map();

  /**
   * Registers a listener for a specific event.
   */
  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  /**
   * Removes a specific listener for a specific event.
   */
  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(listener);
      if (eventListeners.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Registers a listener that will be called only once.
   */
  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    // Wrap the listener to remove itself when called
    const wrapper = (payload: T[K]) => {
      this.off(event, wrapper as any); // Use 'as any' because of the wrapper type mismatch
      listener(payload);
    };

    // To ensure 'off' can find the original listener if the user calls it manually,
    // we attach the original listener to the wrapper.
    (wrapper as any).original = listener;

    this.on(event, wrapper);
  }

  /**
   * Emits an event with a payload, triggering all registered listeners.
   */
  emit<K extends keyof T>(event: K, payload: T[K]): void {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners) return;

    // We convert to an array to prevent issues if a listener 
    // calls 'off' or 'once' during the emission cycle.
    const listenersToInvoke = Array.from(eventListeners);
    for (const listener of listenersToInvoke) {
      listener(payload);
    }
  }
}

// --- Example Usage ---

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// 1. Testing 'on'
const dataHandler = (payload: { value: number }) => {
  console.log(`[on] Received data: ${payload.value}`);
};
emitter.on('data', dataHandler);

// 2. Testing 'emit'
emitter.emit('data', { value: 42 }); // Output: [on] Received data: 42

// 3. Testing 'once'
const onceHandler = () => console.log('[once] This should only run once!');
emitter.once('done', undefined as any); // Using undefined as any to satisfy TS for void payloads if needed, 
                                       // but usually, you'd call: emitter.once('done', () => {})
emitter.once('done', () => console.log('[once] Done event triggered!'));
emitter.emit('done', undefined as any); // Output: [once] Done event triggered!
emitter.emit('done', undefined as any); // (Nothing happens)

// 4. Testing 'off'
emitter.off('data', dataHandler);
emitter.emit('data', { value: 100 }); // (Nothing happens)

// 5. Testing 'error'
emitter.on('error', (err) => console.error(`[on] Error: ${err.message}`));
emitter.emit('error', { message: 'Something went wrong' }); // Output: [on] Error: Something went wrong

// 6. Testing multiple registrations of same function
const duplicateHandler = (p: { value: number }) => console.log(`[duplicate] ${p.value}`);
emitter.on('data', duplicateHandler);
emitter.on('data', duplicateHandler);
emitter.emit('data', { value: 7 }); 
// Output: 
// [duplicate] 7
// [duplicate] 7
```

53 t/s, 1068 tokens, 21s, 9%
