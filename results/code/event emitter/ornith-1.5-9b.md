# Ornith 1.5 9B
Model: ornith-1.5-9b
Test: Typed Event Emitter
Created: 2026-11-30T13:56:09.849Z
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

# Typed Event Emitter

Here's a complete, self-contained implementation:

```typescript
/**
 * A generic event emitter whose methods are typed against an event map.
 *
 * Example event map:
 *   type Events = {
 *     data:  { value: number };
 *     error: { message: string };
 *     done:  void;
 *   };
 */

export class TypedEventEmitter<E extends Record<string, unknown>> {
    // Map each event name to the list of listeners registered for it.
    private readonly listeners: { [K in keyof E]: Array<(payload: E[K]) => void> } = {};

    /**
     * Register a listener for an event. The same function may be added more
     * than once; every registration is tracked independently and will fire on
     * each emission.
     */
    public on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        this.listeners[event].push(listener);
    }

    /**
     * Remove a previously registered listener. Only the exact function passed
     * is removed; other registrations of different functions are untouched.
     */
    public off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        const list = this.listeners[event];
        if (!list) return;

        for (let i = 0; i < list.length; i++) {
            if (list[i] === listener) {
                list.splice(i, 1);
                break; // remove only the first matching registration
            }
        }
    }

    /**
     * Register a listener that fires exactly once. After its first emission it
     * is automatically removed so subsequent emits do nothing for it.
     */
    public once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        this.on(event, (...args) => {
            // Remove the wrapper before invoking so a re-entrant call won't
            // trigger another invocation.
            this.off(event, (...innerArgs) => listener(...innerArgs));
            listener(...args);
        });
    }

    /**
     * Emit an event to all currently registered listeners for it. If no
     * listeners are registered nothing happens.
     */
    public emit<K extends keyof E>(event: K, payload: E[K]): void {
        const list = this.listeners[event];
        if (!list || list.length === 0) return;

        // Iterate over a copy so that listeners may safely add or remove other
        // listeners during emission without corrupting the iteration.
        for (const listener of [...list]) {
            listener(payload);
        }
    }
}
```

## Example usage

```typescript
type Events = {
    data:  { value: number };
    error: { message: string };
    done:  void;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => console.log('got data:', payload.value));
emitter.once('error', (payload) => console.log('one-time error:', payload.message));

// Emitting with no listeners is a safe no-op.
emitter.emit('done'); // nothing happens

emitter.on('data', (payload) => console.log('second listener:', payload.value));
emitter.emit('data', { value: 42 }); // both data listeners fire

emitter.off('data', (payload) => console.log('got data:', payload.value));
emitter.emit('data', { value: 99 }); // only the second listener fires now

// The once('error') listener has already been removed, so this does nothing.
emitter.emit('error', { message: 'boom' });
```

## Key design points

| Requirement | How it's handled |
|---|---|
| **Generic over an event map** | `E extends Record<string, unknown>` lets each property be typed independently via `E[K]`. |
| **`once` fires once then removes itself** | Wraps the listener and calls `off` on first invocation before running it. |
| **`off` removes only the exact function** | Uses strict `===` comparison, not reference equality by name or identity-by-type. |
| **Same listener registered multiple times** | Each call pushes a separate entry into the array; each fires independently. |
| **No listeners → no-op** | Early return when the list is empty/missing. |
| **Safe concurrent modification** | `emit` iterates over `[...list]`, so listeners adding/removing peers won't break iteration. |

The generic constraint `E extends Record<string, unknown>` ensures every event payload type is preserved at compile time while still allowing arbitrary object-shaped maps like the sample above.

174 t/s, 1076 tokens, 6s, 9%
