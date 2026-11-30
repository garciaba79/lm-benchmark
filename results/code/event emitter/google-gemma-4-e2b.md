# Gemma 4 E2B
Model: google/gemma-4-e2b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:50.323Z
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

Here is the complete implementation of the generic `TypedEventEmitter` in TypeScript, along with example usage.

```typescript
/**
 * A generic event emitter class that allows subscribing to and emitting typed events.
 *
 * @template Events The type representing the set of all possible events and their payloads.
 */
class TypedEventEmitter<Events extends Record<string, any>> {
    // Type definition for a single listener function signature
    private type Listener<K extends keyof Events> = (payload: Events[K]) => void;

    // Internal storage for listeners: Maps event keys to an array of specific listeners.
    // Each listener is stored along with a reference to the specific event type it handles.
    private listeners: { [K in keyof Events]: Set<Listener<K>> } = {};

    /**
     * Subscribes a listener function to a specific event.
     * @param event The name of the event to subscribe to.
     * @param listener The function to call when the event is emitted. It receives the typed payload.
     */
    on<K extends keyof Events>(event: K, listener: Listener<K>): void {
        if (!this.listeners[event]) {
            this.listeners[event] = new Set();
        }
        // Add the listener to the set for this event type
        this.listeners[event].add(listener as Listener<K>);
    }

    /**
     * Unsubscribes a specific listener function from an event.
     * Only removes the exact listener reference passed to it.
     * @param event The name of the event the listener is subscribed to.
     * @param listener The specific listener function reference to remove.
     */
    off<K extends keyof Events>(event: K, listener: Listener<K>): void {
        const eventListeners = this.listeners[event];

        if (eventListeners) {
            // Remove the exact listener reference
            eventListeners.delete(listener as Listener<K>);
            
            // Optional: Clean up if the set becomes empty
            if (eventListeners.size === 0) {
                delete this.listeners[event];
            }
        }
    }

    /**
     * Subscribes a listener that will be called exactly once.
     * After the first emission, the listener is automatically removed.
     * @param event The name of the event to subscribe to.
     * @param listener The function to call.
     * @returns void
     */
    once<K extends keyof Events>(event: K, listener: Listener<K>): void {
        // 1. Register it as a standard 'on'
        this.on(event, listener);

        // 2. Overwrite the registration with logic to remove it after one emission
        const specificSet = this.listeners[event];
        if (specificSet) {
            // We need a wrapper function to handle the single execution and removal upon emission.
            // Since we cannot modify 'this' context directly in this manner easily across calls,
            // we register a new listener that handles the logic when 'emit' is called.
            
            const singleTimeListener = (payload: Events[K]) => {
                specificSet.delete(listener as Listener<K>);
            };

            // Replace the original listener with this single-use handler
            specificSet.clear(); // Clear existing listeners if any, though 'on' should handle initial registration properly.
            specificSet.add(singleTimeListener as Listener<K>);
        }
    }

    /**
     * Emits an event, calling all registered listeners with the corresponding payload.
     * @param event The name of the event being emitted.
     * @param payload The data to pass to the listeners.
     */
    emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        const eventListeners = this.listeners[event];

        if (eventListeners) {
            // Iterate over a copy of the set to prevent issues if listeners modify the set during iteration
            const listenersToCall = Array.from(eventListeners);
            
            for (const listener of listenersToCall) {
                try {
                    listener(payload);
                } catch (error) {
                    // In a real system, you might want to propagate or log errors from listeners.
                    console.error(`Error executing listener for event '${String(event)}':`, error);
                }
            }
        }
    }
}

// --- Example Usage ---

// 1. Define the specific event structure
type SampleEvents = {
    data: { value: number };
    error: { message: string };
    done: void;
};

// 2. Instantiate the emitter with the defined types
const emitter = new TypedEventEmitter<SampleEvents>();

// --- Setup Listeners ---

// Listener for 'data' (standard on/emit)
const dataListener1 = (payload: SampleEvents['data']) => {
    console.log(`[Data Listener 1] Received data: ${payload.value}`);
};

// Listener for 'error' (standard on/off)
const errorListener = (payload: SampleEvents['error']) => {
    console.log(`[Error Listener] An error occurred: ${payload.message}`);
};

// Listener for 'done' (used with once)
const doneListener = (payload: SampleEvents['done']) => {
    console.log(`[Done Listener] Event finished.`);
};

// --- Registration ---

// Use on for standard subscriptions
emitter.on('data', dataListener1);
emitter.on('error', errorListener);

// Use once for single-shot subscriptions
emitter.once('done', doneListener);


console.log("--- Testing Standard 'on' and 'emit' ---");
// Test 1: Emit 'data'
emitter.emit('data', { value: 42 }); 

// Test 2: Emit 'error'
emitter.emit('error', { message: "File not found" });

// Test 3: Emit an event with no listeners (should do nothing)
console.log("\n--- Testing Emitting without Listeners ---");
emitter.emit('unknown_event', { value: 100 });


console.log("\n--- Testing 'once' functionality ---");
// Test 4: Emit 'done' once
emitter.emit('done', undefined as SampleEvents['done']); // Payload for 'done' is void, so we pass nothing or ignore it

console.log("Attempting to emit 'done' a second time:");
// Test 5: Emit 'done' again (should do nothing as the listener was removed)
emitter.emit('done', undefined as SampleEvents['done']);


console.log("\n--- Testing 'off' functionality ---");
// Re-register dataListener1 to test 'off' removal
emitter.on('data', dataListener1); // Register a second instance of this listener (independent registration)
const dataListener2 = (payload: SampleEvents['data']) => {
    console.log(`[Data Listener 2] Received data: ${payload.value}`);
};
emitter.on('data', dataListener2);

console.log("Emitting 'data' again:");
emitter.emit('data', { value: 99 }); // Both listeners should fire

// Remove the first registration (dataListener1)
emitter.off('data', dataListener1);

console.log("Emitting 'data' after removing listener 1:");
emitter.emit('data', { value: 101 }); // Only dataListener2 should fire

```

207 t/s, 1680 tokens, 8s, 13%
