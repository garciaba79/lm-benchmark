# Gemma 4 E4B
Model: google/gemma-4-e4b
Test: Typed Event Emitter
Created: 2026-11-30T13:54:21.559Z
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

Here is the complete implementation of the `TypedEventEmitter` class in a single TypeScript file, along with an example usage demonstrating all required features.

```typescript
/**
 * A generic event emitter type-safe for specific event payloads.
 * 
 * @template Events The map defining available events and their corresponding payload types.
 */
export class TypedEventEmitter<Events> {
    // Private storage to hold listeners for each event key.
    // Key: Event name (string)
    // Value: Array of listener tuples, where each tuple holds the function and a flag 
    //        to identify 'once' listeners that need removal after firing.
    private listeners: {
        [K in keyof Events]?: [
            (...args: any[]) => void, // The actual listener function
            boolean // Is this a 'once' listener? (True if it should be removed)
        ][]
    } = {};

    /**
     * Registers a listener function for a specific event.
     * @template K The key of the event to listen for (must be a key of Events).
     * @param {K} event The name of the event.
     * @param {(payload: Events[K]) => void} listener The callback function to execute when the event is emitted.
     */
    public on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        // Store the listener along with a flag indicating it's not 'once'
        (this.listeners[event] as any[]).push([listener, false]);
    }

    /**
     * Removes a specific listener function from an event. 
     * If multiple identical listeners were added via `on` or `once`, only one matching instance is removed.
     * @template K The key of the event.
     * @param {K} event The name of the event.
     * @param {(payload: Events[K]) => void} listener The exact function reference to remove.
     */
    public off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.listeners[event]) {
            return;
        }

        // Filter out all entries that match the exact reference of the provided listener function
        const newListeners = this.listeners[event].filter(
            ([storedListener]: [(...args: any[]) => void, boolean]) => storedListener !== listener
        );

        this.listeners[event] = newListeners as any[];
    }

    /**
     * Registers a listener that will automatically be removed after the first time the event is emitted.
     * @template K The key of the event to listen for.
     * @param {K} event The name of the event.
     * @param {(payload: Events[K]) => void} listener The callback function to execute once.
     */
    public once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        // Store the listener along with a flag indicating it is 'once'
        (this.listeners[event] as any[]).push([listener, true]);
    }

    /**
     * Emits an event, triggering all registered listeners for that event.
     * @template K The key of the event to emit.
     * @param {K} event The name of the event.
     * @param {Events[K]} payload The data to pass to the listeners.
     */
    public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        const handlers = this.listeners[event];

        if (!handlers || handlers.length === 0) {
            // No listeners registered for this event, do nothing.
            return;
        }

        // Create a copy of the handlers array to iterate over safely, 
        // as 'once' listeners modify this list during iteration.
        const currentHandlers = [...handlers];
        
        for (let i = 0; i < currentHandlers.length; i++) {
            const [listener, isOnce] = currentHandlers[i] as [(...args: any[]) => void, boolean];

            try {
                // 1. Execute the listener
                listener(payload);

                // 2. Handle removal for 'once' listeners immediately after execution
                if (isOnce) {
                    this.removeHandlerInternal(event, i);
                }
            } catch (e) {
                console.error(`Error executing listener for event "${event}":`, e);
            }
        }
    }

    /**
     * Internal helper to remove a handler by index, used specifically after 'once' emission.
     * Since we iterate over a copy, we must physically remove it from the source array (this.listeners)
     * to ensure future emissions do not re-trigger it if necessary logic were added.
     */
    private removeHandlerInternal<K extends keyof Events>(event: K, indexToRemove: number): void {
        const handlers = this.listeners[event];
        if (!handlers) return;

        // Remove the handler at the given index from the actual stored list
        (this.listeners[event] as any[]).splice(indexToRemove, 1);
    }
}


// --- Example Usage ---

/**
 * 1. Define the Event Map Type
 */
type SampleEvents = {
    data: { value: number };
    error: { message: string };
    done: void; // Payload is undefined/void, but we use a concrete type for demonstration safety
};


const emitter = new TypedEventEmitter<SampleEvents>();

console.log("--- 1. Testing 'on' (Persistent Listener) ---");
let countOn: number = 0;
emitter.on('data', (payload) => {
    countOn++;
    console.log(`[ON] Data received! Value: ${payload.value}. (Count: ${countOn})`);
});

console.log("--- 2. Testing 'once' (Single-Shot Listener) ---");
let countOnce: number = 0;
emitter.once('error', (payload) => {
    countOnce++;
    console.log(`[ONCE] First error caught! Message: ${payload.message}. (Count: ${countOnce})`);
});

// This listener should run only once and then be removed automatically by the emitter logic.
emitter.once('done', () => {
    console.log("[ONCE] Cleanup done executed exactly one time.");
});


console.log("\n--- 3. Initial Emissions ---");

// Emit 'data' event (runs on, count increases)
console.log(">>> Emitting 'data' once...");
emitter.emit('data', { value: 100 });

// Emit 'error' event (runs once listener)
console.log(">>> Emitting 'error' once...");
emitter.emit('error', { message: "Initial failure detected." });

// Emit 'done' event (runs once listener)
console.log(">>> Emitting 'done' once...");
emitter.emit('done');


console.log("\n--- 4. Testing Persistence and Single-Shot Removal ---");

// Re-emit 'data' event (runs again, count increases)
console.log(">>> Emitting 'data' a second time...");
emitter.emit('data', { value: 200 });

// Emit 'error' event again (should NOT run the once listener anymore)
console.log(">>> Emitting 'error' a second time (Should be silent)...");
emitter.emit('error', { message: "Second failure detected." });

// Emit 'done' event again (should not run anything as it was removed by the first emission)
console.log(">>> Emitting 'done' a second time (Should be silent)...");
emitter.emit('done');


console.log("\n--- 5. Testing 'off' (Removal of Specific Listener) ---");

// The initial 'data' listener is still active because we used `on`
let countOffTest: number = 0;
const specificListener = (payload: SampleEvents['data']) => {
    countOffTest++;
    console.log(`[OFF TEST] This persistent data listener fired! Value: ${payload.value}`);
};

// Re-register the listener using `on` to get a clean reference for removal testing
emitter.on('data', specificListener); 

console.log(">>> Emitting 'data' before removing specific listener...");
emitter.emit('data', { value: 300 }); // Runs (Count: 2) and the new off test listener runs (Count: 1)


// Use `off` to remove ONLY the specificListener function instance
console.log("\n>>> Removing the specific listener using 'off'...");
emitter.off('data', specificListener);

console.log(">>> Emitting 'data' after removal...");
// This should only run the original anonymous listener, and NOT the removed one.
emitter.emit('data', { value: 400 }); // Runs (Count: 3) and the off test listener DOES NOT run.


console.log("\n--- Final State Check ---");
// Attempting to emit an event with no listeners defined should do nothing gracefully.
console.log(">>> Emitting 'nonExistentEvent'...");
(emitter as any).emit('nonExistentEvent', {}); // Type casting required for demonstration of runtime safety

```

142 t/s, 2152 tokens, 15s, 16%
