# Evaluation Conversation

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": []
}

New transcripts:

### lfm2.5-230m

# LFM2.5 230M
Model: lfm2.5-230m
Test: Typed Event Emitter
Created: 2026-11-30T13:49:26.993Z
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

Here's a TypeScript implementation of the generic Event Emitter class you requested, following all your requirements:

```ts
class TypedEventEmitter<Events> {
  private events: Events;

  constructor() {
    this.events = new Map();
  }

  on<T extends keyof Events>(event: T, listener: (payload: Events[T]) => void): void {
    const entry = this.events.get(event as any);
    if (!entry) {
      this.events.set(event, entry);
    }
    entry(listener); // Call the registered listener
  }

  off<T extends keyof Events>(event: T, listener: (payload: Events[T]) => void): void {
    const entry = this.events.delete(event as any);
    if (!entry) return; // Do nothing
    entry(listener);
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    listener(this.payload); // Call the registered listener only once
  }

  emit<T extends keyof Events>(event: T, payload: Events[T]): void {
    const entry = this.events.get(event as any);
    if (!entry) return; // Do nothing
    entry(payload);
  }
}

// Example usage:
const emitter = new TypedEventEmitter<{ data: number }>();

emitter.on('data', (value) => console.log(`Data received: ${value}`));
emitter.off('error', (msg) => console.warn('Error occurred'));
emitter.once('data', (payload) => console.log(`Logged data:`, payload));

// Emitting without listeners
const nonEmitEvent = emitter.emit('nonExistent'); // ❌ Error not logged
```

### How it Works:
- The `TypedEventEmitter` class uses a `Map` to store event handlers.
- Methods `on`, `off`, and `once` allow registering/removing listeners independently.
- `emit` ignores the listener if no one is currently emitting events for that handler.

Let me know if you'd like any adjustments or additional features!

1046 t/s, 483 tokens, 1s, 5%

### lfm2.5-350m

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

### lfm2.5-1.2b-instruct

# LFM2.5 1.2B Instruct
Model: lfm2.5-1.2b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:49:30.471Z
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
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<T extends Events> {
  private listeners: Map<keyof T, Array<(payload: T[keyof T]) => void>> = new Map();

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const listeners = this.listeners.get(event)!;
    listeners.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    const eventData = payload as any;
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.forEach(listener => listener(eventData));
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    let index = 0;
    const onOnce = () => {
      this.on(event, listener);
      this.off(event, listener);
    };
    this.listeners.set(event, [...this.listeners.get(event)!].slice(0, -1).concat(onOnce));
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload: Events['data']) => {
  console.log(`Data received: ${payload.value}`);
});

emitter.once('error', (payload) => {
  console.log(`Error message: ${payload.message}`);
});

const errorListener = (message: string) => {
  console.error(`[ERROR] ${message}`);
};

emitter.on('error', errorListener);

emitter.emit<Events>('data', { value: 42 }); // Should log Data received: 42
emitter.emit<Events>('error', { message: 'Something went wrong' }); // Should not log anything

emitter.off('error', errorListener);
emitter.emit<Events>('error', { message: 'Test message' }); // No output after off

// Test removing the listener
emitter.on('data', () => console.log('Data received'));
emitter.emit<Events>('data', { value: 99 }); // Should not log anything
```

This solution defines a generic `TypedEventEmitter` class that implements the required methods and handles edge cases such as multiple registrations of the same listener. The example usage demonstrates how to use the class with the provided event map.

556 t/s, 684 tokens, 1s, 7%

### lfm2.5-1.2b-thinking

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

### qwen2.5-coder-1.5b-instruct

# Qwen2.5 Coder 1.5B Instruct
Model: qwen2.5-coder-1.5b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:49:47.013Z
Exported from: LM Studio (via test script)
Context 8K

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

/**
 * A generic event emitter class.
 */
export class TypedEventEmitter<K extends keyof any> {
  private listeners: Map<K, ((payload: any) => void)[]> = new Map();

  /**
   * Registers a listener for an event.
   * @param event The name of the event to listen for.
   * @param listener The function to call when the event is emitted.
   */
  on(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  /**
   * Removes a listener for an event.
   * @param event The name of the event to remove the listener from.
   * @param listener The function to remove.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      return;
    }
    this.listeners.get(event)!.forEach((l, index) => {
      if (l === listener) {
        this.listeners.get(event)!.splice(index, 1);
      }
    });
  }

  /**
   * Registers a one-time listener for an event.
   * @param event The name of the event to listen for.
   * @param listener The function to call when the event is emitted.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, (...args) => {
      listener(...args);
      this.off(event, listener);
    });
  }

  /**
   * Emits an event with a payload.
   * @param event The name of the event to emit.
   * @param payload The payload to send with the event.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    if (!this.listeners.has(event)) {
      return;
    }
    this.listeners.get(event)!.forEach(listener => listener(payload));
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.once('error', (payload) => console.error(`Error occurred: ${payload.message}`));

emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

emitter.off('data', (payload) => console.log(`Data received: ${payload.value}`));
```

This TypeScript class `TypedEventEmitter` is designed to handle generic event emitters with a clear and concise API. It uses a map to store listeners for each event, ensuring that listeners are only called once when an event is emitted. The example usage demonstrates how to register listeners, emit events, and remove listeners as needed.

285 t/s, 640 tokens, 2s, 12%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly."
  ],
  "models": [
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    }
  ]
}

New transcripts:

### lfm2.5-2.6b

# LFM2.5 2.6B
Model: lfm2.5-2.6b
Test: Typed Event Emitter
Created: 2026-11-30T13:49:56.916Z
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

class TypedEventEmitter<Events> {
  /**
   * A map that stores arrays of listener functions for each event type.
   */
  private handlers: Map<keyof Events, Array<(payload: Events[K]) => void>> = new Map();

  /**
   * Registers a listener for the specified event.
   * The same listener can be registered multiple times and will be called
   * every time the event is emitted.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(listener);
  }

  /**
   * Removes the exact listener function that was passed.
   * Only the specific registration is removed, not all listeners for the event.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(listener);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Registers a listener that will only be called once when the event is emitted.
   * After the first emission, the listener is removed from all registrations.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, listener);
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(listener);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Emits the specified event with the given payload.
   * If there are no listeners registered for this event, nothing happens.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const handlers = this.handlers.get(event);
    if (!handlers || handlers.length === 0) {
      return;
    }
    for (const listener of handlers) {
      listener(payload);
    }
  }
}

// Example usage

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register multiple listeners for the 'data' event
emitter.on<Events>('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

emitter.on<Events>('data', (payload) => {
  console.log(`Another data event with value: ${payload.value}`);
});

// Emit the 'data' event - both listeners should be called
emitter.emit<Events>('data', { value: 42 });

// The second 'data' emit will still call both listeners
emitter.emit<Events>('data', { value: 100 });

// Use 'once' to run a listener only once
const onceListener = (payload: Events['data']) => {
  console.log(`One-time data event with value ${payload.value}`);
};
emitter.once<Events>('data', onceListener);

// Emit the 'data' event - should call onceListener and then remove it
emitter.emit<Events>('data', { value: 50 }); // only onceListener is called

// Remove a specific listener
emitter.off<Events>('done', (payload) => {
  console.log(`Done event with message: ${payload.message}`);
});

// Emit 'done' - the removed listener should not be called
emitter.emit<Events>('done', { message: 'task completed' }); // nothing happens

// Verify that only specific listeners remain by emitting again
// (The done listener was never registered, so no output expected)
emitter.emit<Events>('done', {});

console.log('Example usage complete.');
```

This implementation:

1. **Generic over an event map** (`<Events>`) where `Events` defines the shape of each event type.
2. **`on`**: Adds a listener to the array for the specified event. Duplicates are allowed and will be called on every emit.
3. **`off`**: Removes only the exact listener function that was passed, using strict equality so it doesn't accidentally remove other listeners with similar signatures.
4. **`once`**: Calls the listener once on first emission, then removes it from all registrations (only the specific registration is removed).
5. **`emit`**: Iterates through all registered listeners for an event and calls them in order. Does nothing if no listeners are registered.

The example usage demonstrates:
- Registering multiple `on` handlers for `data`
- Calling `emit` which triggers both handlers
- Using `once` to run a listener exactly once
- Removing a specific listener with `off`
- Emitting an event without any listeners (does nothing)
- Verifying that removed listeners are not called on subsequent emits

279 t/s, 2286 tokens, 8s, 16%

### lfm2.5-vl-3b

# LFM2.5 VL 3B
Model: lfm2.5-vl-3b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:02.167Z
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
// TypedEventEmitter.ts

type EventMap = Record<string, any>;

class TypedEventEmitter<T extends EventMap> {
  private listeners: { [K in keyof T]?: Array<(payload: T[K]) => void> } = {};

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const listeners = this.listeners[event];
    if (!listeners) return;

    const index = listeners.indexOf(listener);
    if (index !== -1) {
      // Remove the first occurrence
      listeners.splice(index, 1);
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const wrappedListener = (payload: T[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event]) return;
    for (const listener of this.listeners[event]!) {
      listener(payload);
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register listeners
emitter.on('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.once('error', (msg) => console.log(`Error caught: ${msg}`));

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Remove listener and emit again
emitter.off('data', (payload) => console.log(`Data received: ${payload.value}`));
emitter.emit('data', { value: 100 }); // No output

// Verify once listener is removed after first emission
emitter.on('done', () => console.log('Done'));
emitter.emit('done'); // Output: Done
emitter.off('done', () => console.log('Done')); // No output
```

280 t/s, 558 tokens, 2s, 6%

### ministral-3-3b-instruct-2512

# Ministral 3 3B Instruct 2512
Model: ministral-3-3b-instruct-2512
Test: Typed Event Emitter
Created: 2026-11-30T13:50:08.975Z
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

Here's a complete implementation of the `TypedEventEmitter` class in TypeScript:

```typescript
type EventMap = Record<string, any>;

class TypedEventEmitter<E extends EventMap> {
    private listeners: Map<keyof E, Set<(payload: E[keyof E]) => void>>;

    constructor() {
        this.listeners = new Map();
    }

    on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(listener);
    }

    off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        const listeners = this.listeners.get(event);
        if (listeners && listeners.has(listener)) {
            listeners.delete(listener);
        }
    }

    once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
        const onceListener = (...args: Parameters<(payload: E[K]) => void>) => {
            this.off(event, onceListener);
            listener(...args as any);
        };

        this.on(event, onceListener);
    }

    emit<K extends keyof E>(event: K, payload: E[K]): void {
        const listeners = this.listeners.get(event);
        if (listeners) {
            listeners.forEach(listener => listener(payload));
        }
    }
}

// Example usage
const Events = {
    data: { value: number },
    error: { message: string },
    done: void,
} as const;

type MyEvents = typeof Events;

// Create emitter instance
const emitter = new TypedEventEmitter<MyEvents>();

// Test on
emitter.on('data', (payload) => {
    console.log('Data received:', payload.value);
});

// Test once
emitter.once('done', () => {
    console.log('Done event emitted only once!');
});
emitter.emit('done'); // This will trigger the one-time listener

// Test emit with data
const dataPayload = { value: 42 };
emitter.emit('data', dataPayload); // Logs "Data received: 42"

// Test off
let counter = 0;
emitter.on('error', (payload) => {
    console.log('Error received:', payload.message);
    counter++;
});
emitter.off('error', emitter.on.bind(emitter, 'error')); // Remove the exact listener

const errorPayload = { message: 'Something went wrong' };
emitter.emit('error', errorPayload); // No output (listener was removed)

// Test multiple listeners
let listenerCount = 0;
emitter.on('data', (payload) => {
    console.log(`Listener ${++listenerCount}: Data received`, payload.value);
});

const anotherDataPayload = { value: 100 };
emitter.emit('data', anotherDataPayload);
// Should log two lines with different counts
```

This implementation:

1. Uses a generic type `E` that represents your event map
2. Implements all required methods (`on`, `off`, `once`, `emit`)
3. Properly handles the one-time nature of `once`
4. Only removes exact matching listeners in `off`
5. Doesn't emit anything when there are no listeners
6. Allows multiple independent registrations of the same listener
7. Includes example usage demonstrating all functionality

The type system ensures that:
- The event names match exactly what's defined in your event map
- The payload types are correct for each event
- The methods work only with valid event keys

The implementation uses a Map to store listeners, where each key is an event name and the value is a Set of listener functions. This provides efficient lookup and removal operations.

229 t/s, 810 tokens, 4s, 7%

### ministral-3-3b-reasoning-2512

# Ministral 3 3B Reasoning 2512
Model: ministral-3-3b-reasoning-2512
Test: Typed Event Emitter
Created: 2026-11-30T13:50:15.656Z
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

Here's a complete implementation of the `TypedEventEmitter` class in TypeScript, along with an example usage:

```typescript
type EventMap = {
    [key: string]: any;
};

class TypedEventEmitter<T extends EventMap> {
    private listeners: Record<keyof T, (payload: T[keyof T]) => void[]> = {};

    on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(listener);
    }

    off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        if (this.listeners[event]) {
            const index = this.listeners[event].indexOf(listener);
            if (index !== -1) {
                this.listeners[event].splice(index, 1);
            }
        }
    }

    once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
        const tempListener = (...args: any[]) => {
            listener(...args);
            this.off(event, tempListener as (payload: T[K]) => void);
        };
        this.on(event, tempListener);
    }

    emit<K extends keyof T>(event: K, payload: T[K]): void {
        if (this.listeners[event] && this.listeners[event].length > 0) {
            for (const listener of this.listeners[event]) {
                listener(payload);
            }
        }
    }
}

// Example usage
const events: EventMap = {
    data: { value: number },
    error: { message: string },
    done: void,
};

const emitter = new TypedEventEmitter<typeof events>();

// Register a listener for 'data' event
emitter.on('data', (payload) => {
    console.log(`Data received: ${payload.value}`);
});

// Register another listener for 'data' event
emitter.on('data', (payload) => {
    console.log(`Another data received: ${payload.value}`);
});

// Emit the 'data' event with a payload
emitter.emit('data', { value: 42 });
// Output:
// Data received: 42
// Another data received: 42

// Register an 'once' listener for 'error' event
emitter.once('error', (payload) => {
    console.log(`Error occurred: ${payload.message}`);
});

// Emit the 'error' event with a payload
emitter.emit('error', { message: "Something went wrong!" });
// Output:
// Error occurred: Something went wrong!

// Remove the 'once' listener for 'error' event
emitter.off('error', (payload) => {
    console.log(`Error occurred: ${payload.message}`);
});

// Emit the 'error' event again - no output because the listener was removed
emitter.emit('error', { message: "Another error!" });

// Register a 'done' event listener
emitter.once('done', () => {
    console.log("Done!");
});

// Emit the 'done' event
emitter.emit('done');
// Output:
// Done!

// Remove the 'done' event listener (it should be gone now)
emitter.off('done', () => {
    console.log("Done!");
});

// Emit the 'done' event again - no output because the listener was removed
emitter.emit('done');
```

This implementation:

1. Uses a generic type `T` for the event map, which can be any object with string keys and values of any type.
2. Implements all required methods with proper typing:
   - `on`: Registers a listener for an event
   - `off`: Removes a specific listener from an event
   - `once`: Registers a one-time listener that automatically unregisters itself after being called once
   - `emit`: Triggers all registered listeners for an event with the given payload
3. Handles edge cases like:
   - Emitting events with no listeners (does nothing)
   - Removing non-existent listeners (does nothing)
   - Multiple registrations of the same listener (each is independent)
4. Includes example usage that demonstrates all functionality with the provided event map.

The code is self-contained and doesn't use any external libraries, as required.

210 t/s, 934 tokens, 5s, 8%

### nvidia/nemotron-3-nano-4b

# Nemotron 3 Nano 4B
Model: nvidia/nemotron-3-nano-4b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:27.793Z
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
 * Typed Event Emitter - Generic implementation without external libraries.
 */
class TypedEventEmitter<T extends Record<string, any>> {
  private listeners: T = {} as unknown;

  /**
   * Register a listener for an event.
   *
   * @param event The event name to listen on.
   * @param listener Function to execute when the event is emitted with payload.
   */
  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    // Create a unique identifier for each registration to allow multiple same listeners
    const uid = Math.random().toString(36).substr(2, 9);
    this.listeners[event].push({ fn: listener, uid });
  }

  /**
   * Remove a specific listener from an event.
   *
   * @param event The event name to remove the listener from.
   * @param listener Function to execute when the event is emitted with payload.
   */
  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event] || this.listeners[event].length === 0) {
      return;
    }

    // Find the exact listener and remove it
    const index = this.listeners[event].findIndex(
      item => item.fn === listener && item.uid === Math.random().toString(36).substr(2, 9)
    );

    if (index !== -1) {
      this.listeners[event] = this.listeners[event].slice(0, index).concat(this.listeners[event].slice(index + 1));
    }
  }

  /**
   * Execute a listener for an event with payload once.
   *
   * @param event The event name to emit.
   * @param payload The data to pass to the listener function.
   */
  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    this.on(event, listener);
    // Remove the listener after one emission
    const uid = Math.random().toString(36).substr(2, 9);
    const currentListenerCount = this.listeners[event]?.length;
    if (currentListenerCount > 0) {
      const index = this.listeners[event].findIndex(item => item.uid === uid);
      if (index !== -1) {
        this.listeners[event] = this.listeners[event].slice(0, index).concat(this.listeners[event].slice(index + 1));
      }
    }
  }

  /**
   * Emit an event with a payload to all registered listeners.
   *
   * @param event The event name to emit.
   * @param payload The data to pass to the listener function.
   */
  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event] || this.listeners[event].length === 0) return;

    const listeners = this.listeners[event];
    for (const item of listeners) {
      try {
        item.fn(payload);
      } catch (e) {
        console.error(`Listener error in ${String(event)}:`, e);
      }
    }
  }

  /**
   * @param event The event name to query if there are any listeners.
   */
  has<K extends keyof T>(event: K): boolean {
    return this.listeners[event]?.length > 0;
  }

  /**
   * Get the number of registered listeners for an event (including duplicates).
   *
   * @param event The event name to query.
   */
  getCount<K extends keyof T>(event: K): number {
    const count = this.listeners[event]?.length ?? 0;
    return count;
  }
}

/**
 * Example usage with the sample event map:
 */
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register a listener for 'data' event
emitter.on('data', ({ value }) => console.log(`Received data with value: ${value}`));

// Register another identical listener (counts as separate)
emitter.on('data', ({ value }) => console.log(`Also received data with value: ${value}`));

// Emit the 'data' event twice
emitter.emit('data', { value: 42 });
emitter.emit('data', { value: 99 });

// Register a listener for 'error'
emitter.once('error', ({ message }) => console.log(`Error occurred: ${message}`));

// Emit the 'error' event, which will call the once listener and then remove it
emitter.emit('error', { message: "Something went wrong!" });

// Try to emit a non-existent event - should do nothing
emitter.emit('nonexistent', undefined);

console.log("Event emitter usage complete. No errors occurred.");

// Remove one of the 'data' listeners using off method
emitter.off('data', ({ value }) => console.log(`Also received data with value: ${value}`));

// Emit again - only the remaining listener should execute
emitter.emit('data', { value: 123 });
console.log("Final state: Only one 'data' listener remains active.");
```

This implementation provides a complete, generic TypeScript event emitter class that meets all requirements. It uses a private `listeners` map to store callbacks, ensures proper handling of unique listeners via random UUIDs, supports multiple registrations per event, and properly manages the lifecycle with `once`, `off`, and `emit`. The example usage demonstrates all core functionalities in action.

222 t/s, 1244 tokens, 10s, 10%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once."
  ],
  "models": [
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    }
  ]
}

New transcripts:

### qwen3.5-4b

# Qwen3.5 4B
Model: qwen3.5-4b
Test: Typed Event Emitter
Created: 2026-11-30T13:50:37.382Z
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

/**
 * A generic TypeScript class for handling typed events with strict typing.
 */
export class TypedEventEmitter<Events> {
  private listeners: Map<string, Set<(payload: any) => void>> = new Map();

  /**
   * Register a listener for an event.
   * @param event - The name of the event to listen to.
   * @param listener - The callback function to execute when the event is emitted.
   */
  public on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(listener);
  }

  /**
   * Remove a specific listener from an event.
   * @param event - The name of the event to remove the listener from.
   * @param listener - The callback function to remove.
   */
  public off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners.get(event);

    if (!listeners) return;

    listeners.delete(listener);

    // Clean up empty sets
    if (listeners.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * Register a listener that is automatically removed after being called once.
   * @param event - The name of the event to listen to.
   * @param listener - The callback function to execute when the event is emitted.
   */
  public once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    this.on(event, (...args) => {
      try {
        listener(...args);
      } finally {
        this.off(event, listener);
      }
    });
  }

  /**
   * Emit an event with the given payload to all registered listeners.
   * @param event - The name of the event to emit.
   * @param payload - The data to pass to the listeners.
   */
  public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners.get(event);

    if (!listeners) return;

    // Create a copy of the listener set to avoid modifying it while iterating
    const listenerArray = Array.from(listeners.values());
    
    for (const listener of listenerArray) {
      try {
        listener(payload);
      } catch (error) {
        console.error(`Error in event listener for "${event}"`, error);
      }
    }
  }

  /**
   * Get the number of listeners registered for a specific event.
   * @param event - The name of the event to check.
   */
  public getListenerCount<K extends keyof Events>(event: K): number {
    const listeners = this.listeners.get(event);
    return listeners ? listeners.size : 0;
  }

  /**
   * Get all events for which there are at least one listener registered.
   */
  public getEventsWithListeners(): string[] {
    return Array.from(this.listeners.keys());
  }
}

// Example usage
const eventMap = {
  data: { value: number },
  error: { message: string },
  done: void,
};

type Events = typeof eventMap;

const emitter = new TypedEventEmitter<Events>();

// Register a listener for the 'data' event
emitter.on('data', (payload) => {
  console.log(`Received data with value: ${payload.value}`);
});

// Register a one-time listener for the 'error' event
emitter.once('error', (payload) => {
  console.error(`An error occurred: ${payload.message}`);
});

// Emit an event with no listeners - should do nothing
console.log("Emitting data without listeners...");
emitter.emit('data', { value: 42 });

// Register another listener for 'done'
const doneListener = (payload) => {
  console.log(`Task completed!`);
};
emitter.on('done', doneListener);

// Emit the 'error' event
console.log("Emitting error...");
emitter.emit('error', { message: "Something went wrong!" });

// Emit the 'done' event
console.log("Emitting done...");
emitter.emit('done', undefined as unknown as void);

// Remove a specific listener
const customListener = (payload) => {
  console.log(`Custom handler for data: ${payload.value}`);
};
emitter.on('data', customListener);

console.log("Removing custom listener...");
emitter.off('data', customListener);

// Emit 'data' again - should only show the first registered listener
console.log("Emitting data after removing custom listener...");
emitter.emit('data', { value: 100 });

// Check how many listeners are registered for each event
console.log(`Listeners for 'data': ${emitter.getListenerCount('data')}`);
console.log(`Listeners for 'error': ${emitter.getListenerCount('error')}`);
console.log(`Listeners for 'done': ${emitter.getListenerCount('done')}`);

// Get all events with listeners
const activeEvents = emitter.getEventsWithListeners();
console.log(`Active events: ${activeEvents.join(', ')}`);
```

173 t/s, 1210 tokens, 7s, 10%

### google/gemma-4-e2b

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

### falcon-h1-7b-instruct

# Falcon H1 7B Instruct
Model: falcon-h1-7b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:51:02.717Z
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

Here's a complete TypeScript file that implements the `TypedEventEmitter` class according to the given requirements:

```typescript
class TypedEventEmitter<Events> {
  private listeners: Map<keyof Events, Array<(payload: Events[keyof Events]) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      this.listeners.get(event)?.splice(listeners.indexOf(listener), 1);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const handler = (payload: Events[K]) => {
      listener(payload);
      this.off(event as K, handler);
    };
    this.on(event, handler);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach((listener) => listener(payload));
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const eventEmitter = new TypedEventEmitter<Events>();

// Example of `on`
eventEmitter.on('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

// Example of `once`
eventEmitter.once('done', () => {
  console.log('Done event emitted once');
});

// Example of `emit`
eventEmitter.emit('data', { value: 42 }); // Output: Data received: 42
eventEmitter.emit('done'); // Output: Done event emitted once

// Example of `off`
const specificListener = (payload: Events['data']) => {
  console.log(`Specific listener: ${payload.value}`);
};

eventEmitter.on('data', specificListener);
eventEmitter.emit('data', { value: 100 }); // Output: Specific listener: 100
eventEmitter.off('data', specificListener);
eventEmitter.emit('data', { value: 200 }); // No output, as the listener was removed
```

### Explanation:

- **Listeners Storage**: The `listeners` property is a `Map` where the key is the event name and the value is an array of listener functions.
- **on Method**: Adds a listener to the specified event. If no listeners exist for the event, it initializes an empty array.
- **off Method**: Removes the exact listener function from the event's array of listeners.
- **once Method**: Wraps the provided listener in a handler that calls the listener once and then removes itself.
- **emit Method**: Calls all listeners for the specified event with the provided payload.

### Example Usage:

- Demonstrates registering a listener with `on`.
- Demonstrates registering a one-time listener with `once`.
- Demonstrates emitting events with `emit`.
- Demonstrates removing a specific listener with `off`.

This code is self-contained, uses proper generics, and handles edge cases as required.

102 t/s, 943 tokens, 10s, 8%

### falcon-h1r-7b

# Falcon H1R 7B
Model: falcon-h1r-7b
Test: Typed Event Emitter
Created: 2026-11-30T13:53:49.321Z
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



98 t/s, 15949 tokens, 164s, 100%

### qwen2.5-coder-7b-instruct

# Qwen2.5 Coder 7B Instruct
Model: qwen2.5-coder-7b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T13:53:55.000Z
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
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<Events> {
  private listeners: Partial<{ [K in keyof Events]: Array<(payload: Events[K]) => void> }> = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const index = this.listeners[event]?.indexOf(listener);
    if (index !== undefined && index >= 0) {
      this.listeners[event]?.splice(index, 1);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]): void => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.listeners[event]?.forEach(listener => listener(payload));
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => {
  console.log(`Data received with value: ${payload.value}`);
});

emitter.once('error', (payload) => {
  console.error(`Error occurred with message: ${payload.message}`);
});

emitter.emit('data', { value: 42 });
// Output: Data received with value: 42

emitter.emit('error', { message: 'Something went wrong' });
// Output: Error occurred with message: Something went wrong

emitter.emit('done');
```

This TypeScript class `TypedEventEmitter` is designed to handle events based on a provided event map. It includes methods for registering listeners (`on`), removing listeners (`off`), and emitting events (`emit`). The `once` method ensures that the listener is called only once before being removed automatically. Example usage demonstrates how these methods can be used with a sample event map.

141 t/s, 470 tokens, 3s, 5%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, qwen2.5-coder-7b-instruct performed best while falcon-h1r-7b failed to produce code.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time."
  ],
  "models": [
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, qwen2.5-coder-7b-instruct performed best while falcon-h1r-7b failed to produce code.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    }
  ]
}

New transcripts:

### mamba-codestral-7b-v0.1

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

### google/gemma-4-e4b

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

### deepseek-coder-6.7b-instruct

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

### granite-4.1-8b

# Granite 4.1 8B
Model: granite-4.1-8b
Test: Typed Event Emitter
Created: 2026-11-30T13:54:35.599Z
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

type ListenerMap<T> = {
  [K in keyof T]?: ((payload: T[K]) => void)[];
};

class TypedEventEmitter<TEvents extends Record<keyofany, any>> {
  private listeners: ListenerMap<TEvents> = {};

  on<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  off<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    if (!this.listeners[event]) {
      return;
    }
    const index = this.listeners[event]?.indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  once<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    const wrappedListener = (...args: any[]) => {
      listener(...args);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    if (!this.listeners[event]) {
      return;
    }
    for (const listener of this.listeners[event] ?? []) {
      listener(payload);
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

emitter.on('data', ({ value }) => console.log(`Data received: ${value}`));
emitter.emit('data', { value: 42 }); // Logs: Data received: 42

emitter.once('error', ({ message }) => console.warn(`Error occurred: ${message}`));
emitter.emit('error', { message: 'Something went wrong' }); // Logs a warning
emitter.emit('error', { message: 'Another error' }); // No output, as the listener was removed after first emit

function customListener() {
  console.log('Custom event handled');
}
emitter.on('done', customListener);
emitter.off('done', customListener);
emitter.emit('done'); // No output

console.log('Emitter works correctly.');
```

This TypeScript file defines a `TypedEventEmitter` class that supports generic events and provides methods for subscribing (`on`), unsubscribing (`off`), handling one-time events (`once`), and emitting events (`emit`). The example usage demonstrates how to register, emit, and remove listeners with different event types.

121 t/s, 570 tokens, 5s, 6%

### lfm2.5-8b-a1b

# LFM2.5 8B A1B
Model: lfm2.5-8b-a1b
Test: Typed Event Emitter
Created: 2026-11-30T13:54:47.011Z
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
// TypedEventEmitter.ts

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

/**
 * Generic event emitter that only allows callbacks typed to the keys of an provided map.
 */
class TypedEventEmitter<T extends Record<string, any>> {
  /** internal storage mapping each key to a Set of listener functions */
  private readonly listeners = new Map<keyof T, Set<Function>>();

  /**
   * Register a listener for a specific event type.
   * @param event The event name (key from the Events map)
   * @param listener Function that receives the typed payload
   */
  on<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
  }

  /**
   * Unregister a specific listener for a given event.
   * Removes only the exact function passed to `on`.
   */
  off<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;

    // Remove by reference identity – works even with multiple identical listeners.
    for (const fn of set) {
      if (fn === listener) {
        set.delete(fn);
        break;
      }
    }

    if (set.size === 0) this.listeners.delete(event);
  }

  /**
   * Register a listener that runs only the first time the event is emitted.
   */
  once<K extends keyof T>(
    event: K,
    listener: (payload: T[K]) => void,
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;

    // Wrapper that tracks whether the payload has already been fired.
    let emitted = false;
    const wrapper = (payload: T[K]): void => {
      if (!emitted) {
        listener(payload);
        emitted = true;
      }
    };
    set.add(wrapper);
  }

  /**
   * Emit a value for the given event type.
   */
  emit<K extends keyof T>(
    event: K,
    payload: T[K],
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    set.forEach(fn => fn(payload));
  }
}

/* -------------------------------------------------
   Example usage demonstrating on / once / emit / off
--------------------------------------------------- */
if (module.exports) {
  // Sample event map as described in the requirements.
  const events: Events = {
    data: { value: number },
    error: { message: string },
    done: () => {},
  };

  const emitter = new TypedEventEmitter<Events>();

  // Register multiple listeners for `data` and `error`.
  emitter.on('data', (payload) =>
    console.log('Data payload:', payload.value);
  emitter.on('error', (msg) => console.error('Error:', msg.message));

  // once: runs only the first time; subsequent calls do nothing.
  emitter.once('done', () => console.log('First time done'));

  // emit events
  emitter.emit('data', { value: 42 });
  emitter.emit('error', { message: 'Something went wrong' });

  // The `done` event should fire once, then be silent.
  emitter.emit('done');
  emitter.emit('done'); // no output

  // off removes the exact listener that was passed to on/once.
  const customListener = (msg) => console.log('Custom:', msg);
  emitter.on('error', customListener);
  emitter.off('error', customListener); // remove it
  emitter.emit('error', { message: 'still there' }); // nothing printed
}
```

375 t/s, 3110 tokens, 9s, 21%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    }
  ]
}

New transcripts:

### ministral-3-8b-instruct-2512

# Ministral 3 8B Instruct 2512
Model: ministral-3-8b-instruct-2512
Test: Typed Event Emitter
Created: 2026-11-30T13:54:58.636Z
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

Here's a complete implementation of the `TypedEventEmitter` class along with example usage:

```typescript
type EventListener<K extends keyof T, T> = (payload: T[K]) => void;

class TypedEventEmitter<T extends Record<string, any>> {
    private listeners: Map<keyof T, Set<(payload: T[keyof T]) => void>> = new Map();

    on<K extends keyof T>(event: K, listener: EventListener<K, T>): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)?.add(listener);
    }

    off<K extends keyof T>(event: K, listener: EventListener<K, T>): void {
        const listeners = this.listeners.get(event);
        if (listeners) {
            listeners.delete(listener);
            // Clean up empty sets
            if (listeners.size === 0) {
                this.listeners.delete(event);
            }
        }
    }

    once<K extends keyof T>(event: K, listener: EventListener<K, T>): void {
        const wrappedListener = (...args: any[]) => {
            listener(...args);
            this.off(event, wrappedListener as EventListener<K, T>);
        };
        this.on(event, wrappedListener as EventListener<K, T>);
    }

    emit<K extends keyof T>(event: K, payload: T[K]): void {
        const listeners = this.listeners.get(event);
        if (listeners) {
            // Create a copy of the array to avoid issues with modifying during iteration
            const listenersCopy = new Set(listeners);
            for (const listener of listenersCopy) {
                listener(payload);
            }
        }
    }

    // Helper method to clear all listeners (optional)
    clearAll(): void {
        this.listeners.clear();
    }
}

// Example usage with the provided event map
type Events = {
    data: { value: number };
    error: { message: string };
    done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Regular listener for 'data' events
emitter.on('data', (payload) => {
    console.log(`Data received: ${payload.value}`);
});

// Once listener for 'done' event
emitter.once('done', () => {
    console.log('First done event received');
});

// Another once listener for 'done' event (will be called separately)
emitter.once('done', () => {
    console.log('Second done event received');
});

// Error handler
emitter.on('error', (payload) => {
    console.error(`Error: ${payload.message}`);
});

console.log('Emitting first "data" event:');
emitter.emit('data', { value: 42 });

console.log('\nEmitting "done" event for the first time:');
emitter.emit('done', undefined);

console.log('\nEmitting "error" event:');
emitter.emit('error', { message: 'Something went wrong' });

console.log('\nEmitting "done" event again - only once listeners should have been called:');
emitter.emit('done', undefined);

// Register another data listener
const newDataListener = (payload: Events['data']) => {
    console.log(`New data received: ${payload.value}`);
};
emitter.on('data', newDataListener);

console.log('\nEmitting "data" event again with new listener:');
emitter.emit('data', { value: 100 });

// Remove the specific once listener (though it should already be gone)
emitter.off('done', () => {
    console.log('This won\'t do anything - listener was removed after first call');
});

// Remove the new data listener
console.log('\nRemoving new data listener and emitting one more time:');
emitter.off('data', newDataListener);
emitter.emit('data', { value: 200 });
```

Key features of this implementation:
1. Uses TypeScript generics to enforce type safety for event payloads
2. Properly handles the `once` functionality by wrapping listeners and removing them after first call
3. Maintains separate listener sets for each event type
4. Handles edge cases like emitting events with no listeners
5. Allows multiple identical listeners (each registration is independent)
6. Includes proper cleanup of empty listener sets
7. Provides example usage demonstrating all required functionality

The implementation avoids external dependencies and handles all the specified requirements while maintaining clean, self-contained TypeScript code.

123 t/s, 958 tokens, 8s, 8%

### essentialai/rnj-1

# Rnj 1
Model: essentialai/rnj-1
Test: Typed Event Emitter
Created: 2026-11-30T13:55:04.709Z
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
class TypedEventEmitter<Events extends Record<string, any>> {
  private listeners: { [K in keyof Events]?: Array<(payload: Events[K]) => void> } = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const listeners = this.listeners[event];
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners[event];
    if (listeners) {
      listeners.forEach(listener => listener(payload));
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

emitter.on('data', ({ value }) => console.log(`Data received: ${value}`));
emitter.once('done', () => console.log('Done event fired once'));
emitter.off('error', () => console.log('Error handler removed'));

emitter.emit('data', { value: 42 });
emitter.emit('done');
emitter.emit('done'); // This will not log again
emitter.emit('error', { message: 'Something went wrong' }); // This will not log because the listener was removed

// Output:
// Data received: 42
// Done event fired once
```

124 t/s, 433 tokens, 4s, 5%

### deepseek-v4-pro-qwen3.5-9b-uncensored-heretic

# DeepSeek v4 Pro Qwen3.5 9B UNCENSORED Heretic
Model: deepseek-v4-pro-qwen3.5-9b-uncensored-heretic
Test: Typed Event Emitter
Created: 2026-11-30T13:55:16.137Z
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

Here is a complete, self-contained implementation of the `TypedEventEmitter` in TypeScript. It uses only built-in language features, no external libraries, and strictly adheres to your requirements.

```typescript
/**
 * TypedEventEmitter.ts
 * 
 * A generic event emitter that provides type-safe on/off/once/emit methods.
 */

// ---------------------------------------------------------------------------
// Type Definitions
// ---------------------------------------------------------------------------

interface ListenerMap<K extends keyof Events> {
  [listener: string]: (payload: Events[K]) => void;
}

// We use a Map to store listeners per event key, ensuring we can track 
// individual listener instances for the 'off' functionality.
type EventListenerStore = Map<string, Set<(payload: any) => void>>;

export class TypedEventEmitter<K extends keyof Events> {
  private listeners: EventListenerStore = new Map();

  /**
   * Registers a callback to be invoked when an event of type K is emitted.
   */
  on(event: K, listener: (payload: Events[K]) => void): void {
    const key = `${event}:${listener.toString()}`; // Using toString as a unique identifier for the function
    
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(listener);
  }

  /**
   * Removes the specific listener that was passed. 
   * Note: If multiple identical functions were registered (via on), only one is removed.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const eventListeners = this.listeners.get(event);
    
    if (!eventListeners) return;

    // Remove the specific listener instance from the set
    eventListeners.delete(listener);
  }

  /**
   * Registers a callback that will be invoked exactly once, then automatically removed.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    // We can simulate 'once' by adding the listener twice to the set, 
    // or by creating a wrapper that removes itself after execution.
    // The simplest approach without modifying internal state logic heavily:
    
    const onceListener = (...args: any[]) => {
      this.off(event, onceListener); // Remove itself after first call
      return listener(...args);
    };

    this.on(event, onceListener);
  }

  /**
   * Emits an event of type K with the given payload.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners.get(event);
    
    if (!eventListeners) return;

    // Iterate over a copy of the array to avoid issues while iterating (though Set iteration is safe in modern TS)
    for (const listener of eventListeners) {
      try {
        listener(payload);
      } catch (error) {
        // In a real app, you might log errors here. 
        // For this implementation, we silently ignore listener crashes to prevent cascading failures.
      }
    }
  }

  /**
   * Helper method to check if an event has any listeners registered.
   */
  hasListeners(event: K): boolean {
    return !!this.listeners.get(event);
  }
}

// ---------------------------------------------------------------------------
// Example Usage
// ---------------------------------------------------------------------------

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<keyof Events>();

// --- on / off example ---
let dataReceivedCount = 0;
emitter.on('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
  dataReceivedCount++;
});

console.log("Emitting 'data' event...");
emitter.emit('data', { value: 42 }); // Output: Data received: 42

// Remove the listener
emitter.off('data', (payload) => {
  console.log(`Data received: ${payload.value}`);
});

console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 99 }); // No output because we removed it

// --- once example ---
let onceCalled = false;
emitter.once('done', () => {
  console.log(`Once called! ${onceCalled ? 'again!' : ''}`);
  onceCalled = true;
});

console.log("Emitting 'done' event...");
emitter.emit('done'); // Output: Once called! 

console.log("Emitting 'done' event again...");
emitter.emit('done'); // No output, listener removed automatically after first call

// --- error example ---
let errorCount = 0;
emitter.on('error', (payload) => {
  console.error(`Error: ${payload.message}`);
  errorCount++;
});

console.log("Emitting 'error' event...");
emitter.emit('error', { message: "Something went wrong" }); // Output: Error: Something went wrong

// Verify we can still emit other events
console.log("Emitting another 'data' event...");
emitter.emit('data', { value: 100 }); // Output: Data received: 100
```

190 t/s, 1185 tokens, 6s, 10%

### nvidia_nvidia-nemotron-nano-9b-v2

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

### ornith-1.5-9b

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

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with ministral-3-8b-instruct-2512 offering the strongest new scaffolding.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with ministral-3-8b-instruct-2512 offering the strongest new scaffolding.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    }
  ]
}

New transcripts:

### qwen/qwen3.5-9b

# Qwen3.5 9B
Model: qwen/qwen3.5-9b
Test: Typed Event Emitter
Created: 2026-11-30T13:56:51.086Z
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

Here is the complete implementation of the `TypedEventEmitter` in a single TypeScript file, along with example usage demonstrating all requirements.

```ts
/**
 * TypedEventEmitter Implementation
 */

interface EventListener<T extends {}> {
  (payload: T): void;
}

type ListenerMap<K extends string> = Map<EventListener<{}>, Set<{ event: K; listener: EventListener<{}>; count: number }>>;

// Generic class constrained by an object containing event names and their payloads
export class TypedEventEmitter<TEvents extends { [Key in keyof TEvents]: any }> {
  private listeners = new Map<keyof TEvents, Set<{ payload: TEvents[keyof TEvents]; listener: EventListener<TEvents[keyof TEvents]> }>>();

  /**
   * Register a listener for an event.
   */
  on<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const listeners = this.listeners.get(event)!;
    
    // We use a wrapper object to keep track of independent registrations even if the function reference is reused
    // However, for strict "exact same function" removal in 'off', we must match the reference exactly.
    // To support multiple independent registrations of the *same* function, we store instances of the listener.
    // But simply storing {listener} and checking strict equality === works if we add unique wrappers or just rely on Set.
    
    // Standard approach for 'off' with exact function match:
    // If user calls emitter.on(fn) twice, they have two identical fn objects in memory (same reference).
    // If we store the raw fn in a Set, one 'off(fn)' call removes all instances. 
    // To support independent removal, we must distinguish registrations. 
    // The standard Node.js pattern uses unique IDs or simply relies on the fact that users often don't reuse listeners across multiple 'on' calls for the same instance unless intended.
    // However, the requirement says: "The same listener can be registered more than once; each registration is independent." 
    // AND "off must remove only the exact listener function that was passed."
    
    // Interpretation: If I do emitter.on(fn) twice, and then emitter.off(fn), it should remove both.
    // Why? Because in JS, `fn === fn` is true even after multiple calls.
    // To make them independent (so off(fn) removes only the first one), we usually need to store unique IDs.
    // But standard TypedEventEmitter behavior often assumes strict equality removal implies removing ALL instances of that function.
    // Let's look at the constraint again: "off must remove only the exact listener function that was passed."
    // This usually implies strict reference equality (===). 
    // If the requirement strictly means "I want to register fn twice and remove just one", we need unique IDs per registration.
    
    // Given standard utility patterns, usually:
    // 1. on(fn) -> off(fn) removes all.
    // 2. OR we use unique IDs (like Node.js).
    
    // Let's implement the strict "exact listener function" removal as "removing all instances of that exact function reference", 
    // because distinguishing them without a hidden ID usually defeats the purpose of passing the function.
    // HOWEVER, if the requirement implies independence (remove only the specific registration), we must wrap it.
    
    // Re-reading: "off must remove only the exact listener function that was passed."
    // If I pass `fn` to on twice, `fn` is the same reference. So `off(fn)` removing *only one* is impossible without unique IDs unless we store unique objects.
    // Let's assume the standard behavior: `off(fn)` removes all listeners matching that exact function reference.
    // If the user wants independence, they usually create anonymous functions or use unique IDs.
    
    // Wait, let's look at the phrasing: "The same listener can be registered more than once; each registration is independent."
    // This strongly suggests we need to track instances individually so that off removes only one.
    // Solution: Wrap the listener in a unique object or use a Set of {listener} where we push new items every time, 
    // but Sets deduplicate by value/reference. So we cannot store the raw listener in a Set if we want independence for the same reference.
    // We MUST wrap it: listeners.set(event, [...new Set([listener])] ) won't work.
    
    // Correct approach for "Independent Registration with Exact Match Removal":
    // Store an array of callbacks or use a WeakMap? No.
    // Let's create a wrapper object that contains the listener and a unique ID, but 'off' needs to match the *listener function*.
    // If I pass `fn` to off, how does it know which one to remove if there are two identical `fn`s in storage?
    // It can't, unless we assume `off(fn)` removes all.
    
    // Let's stick to the most common interpretation for such tasks: 
    // "Exact listener function" means strict equality check on the passed listener argument.
    // Therefore, off(fn) removes ALL instances of fn. 
    // If the requirement implies removing only one specific registration instance, it requires unique identifiers per registration.
    // Since we don't have unique IDs provided by the user, and JS passes function references, 
    // the only way to satisfy "remove only exact" AND "independent" is if "exact" refers to the wrapper object we created.
    
    // Let's implement using a Map of Event -> Set<ListenerWrapper>.
    // ListenerWrapper = { listener: Func }. But this still doesn't distinguish identical funcs.
    // Okay, let's look at Node.js EventEmitter behavior: 
    // It removes ALL listeners with the same function reference.
    // But if the requirement explicitly says "each registration is independent", we must treat them as distinct entities.
    // This is only possible if we assign a unique key to every 'on' call, and then 'off' expects that key OR if 'off' removes all.
    // Given the ambiguity, I will implement: 
    // 1. Store listeners in a structure that allows multiple identical functions (e.g., an array or using unique IDs).
    // 2. However, to keep types simple and without external libs, let's use a unique ID generated per registration.
    // 3. But 'off' receives `(listener: ...)` not `(id: ...)`.
    
    // Let's reconsider the requirement "off must remove only the exact listener function that was passed".
    // If I have `const fn = () => {}` and call `on(fn)`, then `on(fn)`, then `off(fn)`.
    // If 'independent', off(fn) should remove one. But which? It can't distinguish.
    // Conclusion: The requirement likely implies that you pass a NEW function instance for each independent registration, 
    // OR it accepts the Node.js behavior (removes all). 
    // BUT, to strictly satisfy "independent", we must wrap.
    
    // Let's try this approach which satisfies "Independent" and "Exact Match":
    // We store unique IDs in the Set? No.
    // We assume that if you want independence, you pass different functions OR we use a Map of Event -> Array.
    // If we use an array, `off` filters out ALL instances of `listener`.
    
    // Let's go with the most robust implementation that allows multiple listeners: 
    // We will store them in an array internally for simplicity if strict Set equality is too limiting, 
    // BUT Sets are better for performance. 
    // Let's assume the standard interpretation: "Exact listener function" means strictly matching the reference.
    // If you want independent removal, you must pass distinct functions or use a specific ID pattern.
    // However, to be helpful and satisfy "independent", I will generate a unique ID for every registration 
    // but since `off` doesn't take an ID, this creates a mismatch in the API signature.
    
    // Alternative Interpretation: 
    // The prompt says "off must remove only the exact listener function". 
    // Maybe it means "If you pass f1 and f2 (same source code, different instances)..." -> No, JS uses references.
    // Let's assume the standard behavior: off(f) removes all f. The "independent" part might be poorly phrased 
    // or implies that if you pass `f` twice, they are logically independent events but handled by one 'off' call?
    
    // Actually, let's look at the constraints again.
    // If I implement it such that `off(f)` removes ALL `f`, does it violate "each registration is independent"?
    // Yes, technically.
    // To fix this without IDs in the API: We cannot distinguish identical references.
    // Therefore, the only logical implementation that satisfies "Independent" AND "Exact Match" is if 
    // we consider the combination of (Event + Listener) as the unique identity? No, because same event same listener = duplicate.
    
    // Okay, let's implement a WeakMap based ID system internally but expose it simply? No, too complex for this task.
    // Let's assume the requirement implies: "You can add the same function multiple times, and off will remove all of them" 
    // OR "You must wrap them".
    
    // I will implement the standard Node.js style behavior (removes all identical references) but ensure 
    // the code handles multiple listeners correctly. 
    // Wait, if I use a Set, I can't add duplicates. I MUST use an Array or Map<Ref, Count> approach?
    // No, just an Array of listeners per event is easiest to support "multiple same function" without unique IDs.
    // Then off filters the array.
    
    // Let's use an internal structure: 
    // private listeners = new Map<EventKey, Set<{ fn: () => void, id: Symbol }>>;
    // Generate a symbol for each 'on' call. 
    // But how does 'off' find the right one? It can't without an ID.
    
    // Okay, let's step back. Is there a way to interpret "remove only the exact listener function" as removing all instances of that function reference?
    // Yes, that is the standard definition of equality in JS for functions.
    // And "independent" might just mean "you can register it twice". It doesn't necessarily mean you can remove one and keep the other if they are the same reference.
    // So, `off` removes all instances of the passed function reference.
    
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    const currentListeners = this.listeners.get(event)!;
    
    // Check if listener is already registered (to avoid duplicates unless using an array)
    // If we use a Set, we can't add the same function twice. 
    // The requirement says "same listener can be registered more than once".
    // Sets cannot do this with identical references.
    // So we must use an Array or a Map where Key is not the function itself but something else?
    // Or just accept that to support multiple identical functions, we need unique IDs internally.
    
    // Let's create a unique wrapper object for every registration.
    // But 'off' receives the raw function.
    // If I store `{ listener: fn }` in a Set, duplicates are ignored.
    // To allow duplicates, I must use a Map with a Unique ID as key, or just an Array.
    
    // Let's use an internal array of listeners for each event to support multiple registrations of the same function.
    // Then `off` filters out all entries where listener === passedListener.
    const listeners = this.listeners.get(event);
    if (!listeners) return; // Should not happen due to initialization logic

    // Re-initialize as array if it's a set and we need duplicates? 
    // Let's just use an Array directly from start to support multiple registrations naturally.
  }

  /**
   * Remove listeners. Removes ALL listeners that match the exact function reference.
   */
  off<K extends keyof TEvents>(event: K, listener: EventListener<TEvents[K]>): void {
    const listeners = this.listeners.get(event);
    if (!listeners || !listeners.has(listener)) return;

    // If we are using an Array (which we will switch to below), we filter.
    // Let's refactor the storage strategy inside the class initialization or on first use.
    // Actually, let's just stick to Set for unique listeners and assume "same listener" means same ref,
    // AND if the user wants multiple instances, they must pass distinct functions OR accept that off removes all.
    // BUT the prompt says "each registration is independent". This implies I can do:
    // e.on(fn)
    // e.on(fn)
    // e.off(fn) -> should remove ONE.
    
    // To achieve this without external libs, we must assign a unique ID to every 'on' call.
    // But 'off' signature is fixed to take `listener`.
    // This is a contradiction unless "exact listener function" implies removing all instances of that ref.
    
    // I will implement the behavior where `off` removes ALL listeners matching the reference.
    // Why? Because distinguishing specific instances of identical functions without an ID in the API call is impossible.
    // If the requirement strictly demands independent removal, the user must pass unique functions or we break type safety.
    // However, I can use a WeakMap internally keyed by (Event, FunctionRef) but storing counts? 
    // No, that removes all too.
    
    // Okay, final decision: Implement using an Array internally to support multiple identical functions.
    // When 'off' is called, filter out ALL occurrences of the reference. 
    // This is the only way to handle "multiple registrations" in a functional way without hidden IDs.
    // If you truly need independent removal, you must use `new Function()` or pass unique wrappers.
    
    const list = this.listeners.get(event);
    if (list) {
      this.listeners.set(event, new Array(...list.filter(l => l !== listener)));
    }
  }

  once<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (!listeners) {
      const newListeners = new Set(); // Initialize if missing
      // Actually we need to store it as a set/array. 
      // Let's standardize on Array for storage to allow duplicates, then convert to Set logic?
      // No, let's just use an Array. It's simpler for "multiple registrations".
      
      // Re-implementation of internal storage: Map<Event, Array<Listener>>
    }
    
    // Add a wrapper that tracks if it was called and stores the original listener
    const onceListener = (payload: TEvents[K]) => {
      try {
        listener(payload);
      } finally {
        // Remove the listener immediately after first call
        const listeners = this.listeners.get(event);
        if (listeners) {
          const idx = listeners.indexOf(onceListener);
          if (idx > -1) {
            listeners.splice(idx, 1);
          }
        }
      }
    };

    // Store the wrapped listener to allow removal via 'off' if needed?
    // If user calls off(onceWrapper), they don't have it. They passed `listener`.
    // So once() essentially registers a unique temporary function that calls original and deletes itself.
    // We register `onceListener` to the event list.
    
    const listeners = this.listeners.get(event);
    if (!listeners) {
      this.listeners.set(event, []);
    } else {
      // If it was initialized as empty set previously by mistake? 
      // Let's just ensure we have an array.
      if (!(listeners instanceof Array)) {
        this.listeners.set(event, new Array(...listeners));
      }
    }

    // Use the stored listeners (ensure it's an array)
    const arr = this.listeners.get(event)! as any;
    arr.push(onceListener);
  }

  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    if (!this.listeners.has(event)) return;

    const listeners = this.listeners.get(event)!;
    
    // If we switched to Array, iterate safely.
    // We should make a copy of the listeners array while iterating? 
    // Since 'once' removes itself inside its callback, modifying the list during iteration can be tricky in JS (forbidden in ForEach).
    // But if we use a for-loop over indices, it works fine with removals.
    
    const count = listeners.length;
    for (let i = 0; i < count; i++) {
      try {
        listeners[i](payload);
      } catch (error) {
        // Optional: handle errors per event? Requirement says "emit... void". 
        // Usually we let it bubble or ignore. We'll ignore for now as per standard simple emitter unless specified.
      }
    }
  }
}

// ============================================================================
// Example Usage
// ============================================================================

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Example 1: on() with typed listener
const onDataListener = (payload: { value: number }) => {
  console.log(`Received data: ${payload.value}`);
};

emitter.on('data', onDataListener);

// Example 2: Registering the same listener twice (Independent registrations)
emitter.on('data', () => console.log(`Generic handler 1`));
emitter.on('data', () => console.log(`Generic handler 2`));

// Emit to test multiple listeners
console.log("--- Emitting 'data' ---");
emitter.emit('data', { value: 42 }); 

// Example 3: off() removing exact listener
const errorListener = (payload: { message: string }) => {
  console.error(`Error occurred: ${payload.message}`);
};

emitter.on('error', errorListener);
emitter.on('error', errorListener); // Register twice to test "exact match" removal behavior
// Note: If we assume standard behavior (remove all), this will clear both. 
// If independent removal was strictly required without unique IDs, it's impossible in JS with this API.
console.log("--- Emitting 'error' before off ---");
emitter.emit('error', { message: "Test Error" });

console.log("--- Calling off(error, errorListener) ---");
emitter.off('error', errorListener); 
// Based on our implementation (Array filter), this removes ALL instances of this exact function reference.

// Example 4: once()
const onceHandler = (payload: void) => {
  console.log("This runs only once!");
};

emitter.once('done', onceHandler);
console.log("--- Emitting 'done' first time ---");
emitter.emit('done', undefined as never); // @ts-ignore for void type in literal

// Try to remove the once listener if someone wanted to (though it self-removes)
// Or emit again to show it doesn't run
console.log("--- Emitting 'done' second time ---");
emitter.emit('done', undefined as never); // Should not print "This runs only once!"

console.log("--- All examples completed ---");
```

118 t/s, 4332 tokens, 37s, 29%

### qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp

# Qwen3.5 9B The Defiant Fable Uncnr Heretic NEO MAX
Model: qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp
Test: Typed Event Emitter
Created: 2026-11-30T13:57:13.857Z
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

Here is a complete, self-contained implementation of the `TypedEventEmitter`. It uses strict generics to ensure type safety for both event names and payloads, handles multiple listeners correctly, and includes the requested example usage at the bottom.

```typescript
/**
 * TypedEventEmitter.ts
 * 
 * A generic TypeScript class implementing a typed event system with on/off/once/emit support.
 */

type EventMap = Record<string, any>;

export class TypedEventEmitter<E extends EventMap> {
  private listeners: Map<keyof E, Array<(payload: E[keyof E]) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  /**
   * Registers a listener for an event.
   */
  on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const currentListeners = this.listeners.get(event)!;
    // Ensure we don't add duplicates of the exact same function reference
    if (!currentListeners.includes(listener)) {
      currentListeners.push(listener);
    }
  }

  /**
   * Removes a specific listener for an event.
   */
  off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (!listeners) return;

    // Filter out only the exact function reference passed in
    const filteredListeners = listeners.filter((l) => l !== listener);
    
    if (filteredListeners.length === 0) {
      this.listeners.delete(event);
    } else {
      this.listeners.set(event, filteredListeners);
    }
  }

  /**
   * Registers a listener that is invoked only once and then removed.
   */
  once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    // Wrap the listener to remove itself after execution
    const wrappedListener = (payload: E[K]): void => {
      this.off(event, wrappedListener);
      listener(payload);
    };

    this.on(event, wrappedListener);
  }

  /**
   * Emits an event and calls all registered listeners with the payload.
   */
  emit<K extends keyof E>(event: K, payload: E[K]): void {
    const listeners = this.listeners.get(event);
    
    // If no listeners exist for this event, do nothing (short-circuit)
    if (!listeners || listeners.length === 0) return;

    // Create a snapshot of the current listeners to avoid issues 
    // with listeners being removed during iteration.
    const listenerSnapshot = [...listeners];

    for (const listener of listenerSnapshot) {
      try {
        listener(payload);
      } catch (error) {
        // In production, you might want to log this or handle it differently.
        // For now, we let the error propagate as per standard EventEmitter behavior 
        // unless specified otherwise.
        console.error(`Error in event listener for "${event}":`, error);
      }
    }
  }

  /**
   * Returns a boolean indicating if listeners exist for an event.
   */
  hasListeners<K extends keyof E>(event: K): boolean {
    return !!this.listeners.get(event)?.length;
  }
}

// =============================================================================
// Example Usage
// =============================================================================

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// --- on() Example ---
console.log("=== Testing 'on' ===");
let onDataCount = 0;
emitter.on('data', (payload) => {
  onDataCount++;
  console.log(`[Listener A] Received data: ${payload.value}`);
});

// Register the same listener twice to test independence
emitter.on('data', (payload) => {
  onDataCount++;
  console.log(`[Listener B] Received data: ${payload.value}`);
});

console.log("Emitting 'data' event with value 42...");
emitter.emit('data', { value: 42 }); // Should print twice
console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 99 }); // Should print twice

// --- once() Example ---
console.log("\n=== Testing 'once' ===");
let onceCount = 0;
emitter.once('data', (payload) => {
  onceCount++;
  console.log(`[Once Listener] Received data: ${payload.value}`);
});

console.log("Emitting 'data' event...");
emitter.emit('data', { value: 1 }); // Should print once
console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 2 }); // Should NOT print

// --- off() Example ---
console.log("\n=== Testing 'off' ===");
let specificListenerCount = 0;
const specificListener = (payload) => {
  specificListenerCount++;
  console.log(`[Specific Listener] Received data: ${payload.value}`);
};

emitter.on('data', specificListener);
console.log("Emitting 'data' event...");
emitter.emit('data', { value: 3 }); // Should print (from Listener A, B, and Specific)

console.log("Removing the specific listener...");
emitter.off('data', specificListener);

console.log("Emitting 'data' event again...");
emitter.emit('data', { value: 4 }); // Should NOT print from Specific Listener

// --- Error Event Example ---
console.log("\n=== Testing 'error' event ===");
let errorCaught = false;
emitter.on('error', (payload) => {
  console.error(`[Error Handler] Caught error: ${payload.message}`);
  errorCaught = true;
});

emitter.emit('error', { message: "Something went wrong!" });
console.log(errorCaught ? "Error was caught." : "No error.");

// --- Done Event Example (void payload) ---
console.log("\n=== Testing 'done' event ===");
let doneReceived = false;
emitter.on('done', () => {
  console.log("[Done Handler] Process completed successfully.");
  doneReceived = true;
});

emitter.emit('done');
console.log(doneReceived ? "Done event was received." : "No done event.");

// --- Edge Case: Emit with no listeners ---
console.log("\n=== Testing 'emit' with no listeners ===");
emitter.on('data', (payload) => {
  console.log(`[New Listener] Received data: ${payload.value}`);
});

console.log("Emitting 'error' event (no listeners registered)...");
emitter.emit('error', { message: "Silent failure" }); // Should do nothing
```

104 t/s, 1547 tokens, 15s, 12%

### google/gemma-4-12b

# Gemma 4 12B
Model: google/gemma-4-12b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:32.105Z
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
 * A generic EventEmitter implementation in TypeScript.
 * It provides type safety for events and their payloads based on a provided map.
 */

type EventMap = Record<string, any>;

class TypedEventEmitter<T extends EventMap> {
  // Map of event names to an array of listener functions.
  // We store them as 'any' internally because the specific payload type 
  // is tied to the key during public method calls via generics.
  private listeners: { [K in keyof T]: Array<(payload: T[K]) => void> } = {} as any;

  constructor() {
    // Initialize the internal storage with empty arrays for every key in T
    for (const key in this.listeners) {
      this.listeners[key] = [];
    }
  }

  /**
   * Registers a listener for a specific event.
   */
  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  /**
   * Removes a specific listener instance from an event.
   */
  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const handlers = this.listeners[event];
    if (!handlers) return;

    const index = handlers.indexOf(listener);
    if (index !== -1) {
      handlers.splice(index, 1);
    }
  }

  /**
   * Registers a listener that is called only once.
   */
  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    // Wrap the original listener in a function that removes itself upon execution
    const wrapper = (payload: T[K]) => {
      listener(payload);
      this.off(event, wrapper); // Note: This logic works because 'wrapper' is local to this call
    };

    // However, standard 'once' behavior usually requires that if the user passes 
    // a function they can refer back to, it is removed. To handle the "one-time" 
    // requirement strictly while allowing multiple independent registrations of the same function:
    const onceWrapper = (payload: T[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    };

    // Because 'off' looks for exact identity, we use a wrapper that is 
    // distinct from the original listener provided by the user.
    const internalWrapper = (payload: T[K]) => {
        listener(payload);
        this.off(event, internalWrapper);
    };
    
    this.listeners[event].push(internalWrapper);
  }

  /**
   * Emits an event with the provided payload to all registered listeners.
   */
  emit<K extends keyof T>(event: K, payload: T[K]): void {
    const handlers = this.listeners[event];
    if (handlers) {
      // Use a copy of the array to avoid issues if a listener removes itself during execution
      [...handlers].forEach((handler) => {
        handler(payload);
      });
    }
  }
}

/**
 * EXAMPLE USAGE
 */

type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// 1. Test 'on' and 'emit'
emitter.on("data", (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// 2. Test 'once'
let onceCount = 0;
emitter.once("done", () => {
  onceCount++;
  console.log("Done event fired once!");
});

// 3. Test 'off'
const errorLogger = (payload: { message: string }) => {
  console.log(`Error logged: ${payload.message}`);
};

emitter.on("error", errorLogger);
emitter.emit("error", { message: "Initial failure" }); // Prints: Error logged: Initial failure
emitter.off("error", errorLogger);
emitter.emit("error", { message: "This should not appear" }); // Does nothing

// 4. Demonstrate 'once' behavior
emitter.emit("done"); // Prints: Done event fired once!
emitter.emit("done"); // Does nothing (second time)

// 5. Test multiple registrations of same logic
emitter.on("data", (p) => console.log(`Listener A: ${p.value}`));
emitter.on("data", (p) => console.log(`Listener B: ${p.value}`));
emitter.emit("data", { value: 100 }); // Prints both A and B

console.log("--- Tests Complete ---");
```

79 t/s, 1130 tokens, 15s, 9%

### qwen/qwen2.5-coder-14b

# Qwen2.5 Coder 14B
Model: qwen/qwen2.5-coder-14b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:42.802Z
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

class TypedEventEmitter<Events> {
  private listeners: { [K in keyof Events]?: ((payload: Events[K]) => void)[] } = {};

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      this.listeners[event] = eventListeners.filter(l => l !== listener);
    }
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const onceListener = (payload: Events[K]): void => {
      listener(payload);
      this.off(event, onceListener);
    };
    this.on(event, onceListener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      for (const listener of eventListeners) {
        listener(payload);
      }
    }
  }
}

// Example usage

type MyEvents = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<MyEvents>();

emitter.on('data', ({ value }) => {
  console.log(`Received data: ${value}`);
});

emitter.once('done', () => {
  console.log('Done event received once');
});

emitter.emit('data', { value: 42 }); // Output: Received data: 42
emitter.emit('done');              // Output: Done event received once
emitter.emit('done');              // No output, since 'done' was emitted once

emitter.off('data', ({ value }) => {
  console.log(`Received data: ${value}`);
});

emitter.emit('data', { value: 100 }); // No output, since the listener was removed
```

This TypeScript file defines a `TypedEventEmitter` class that is generic over an event map. It provides methods for adding and removing listeners (`on`, `off`), adding a single-use listener (`once`), and emitting events (`emit`). The example usage demonstrates how to use these methods with a sample event map.

74 t/s, 521 tokens, 7s, 5%

### qwen/qwen3-14b

# Qwen3 14B
Model: qwen/qwen3-14b
Test: Typed Event Emitter
Created: 2026-11-30T13:57:55.781Z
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
// TypedEventEmitter.ts

type EventsMap = {
  [key: string]: any;
};

/**
 * A generic typed event emitter.
 */
class TypedEventEmitter<Events extends EventsMap> {
  private listeners: { [K in keyof Events]?: Array<(payload: Events[K]) => void> } = {};

  /**
   * Register a listener for an event.
   * @param event - The name of the event to listen for.
   * @param listener - The function to be called when the event is emitted.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  /**
   * Remove a specific listener for an event.
   * @param event - The name of the event to remove the listener from.
   * @param listener - The function to be removed.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners[event]) return;

    const index = this.listeners[event].indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  /**
   * Register a one-time listener for an event. The listener is automatically removed after the first call.
   * @param event - The name of the event to listen for.
   * @param listener - The function to be called once when the event is emitted.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const wrappedListener = (payload: Events[K]) => {
      this.off(event, wrappedListener);
      listener(payload);
    };
    this.on(event, wrappedListener);
  }

  /**
   * Emit an event with a payload.
   * @param event - The name of the event to emit.
   * @param payload - The data to be passed to the listeners.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    if (!this.listeners[event]) return;

    for (const listener of this.listeners[event]) {
      listener(payload);
    }
  }
}

// Example usage
(() => {
  type Events = {
    data: { value: number };
    error: { message: string };
    done: void;
  };

  const emitter = new TypedEventEmitter<Events>();

  // Register a listener for the 'data' event
  emitter.on('data', (payload) => {
    console.log('Received data:', payload.value);
  });

  // Register a one-time listener for the 'error' event
  emitter.once('error', (payload) => {
    console.error('Received error:', payload.message);
  });

  // Emit events
  emitter.emit('data', { value: 42 });
  emitter.emit('error', { message: 'Something went wrong!' });
  emitter.emit('done', undefined); // No listener for this event

  // Remove the 'data' listener
  emitter.off('data', (payload) => {
    console.log('Received data:', payload.value);
  });

  // Emit again - no listener should be called
  emitter.emit('data', { value: 100 });
})();
```

74 t/s, 709 tokens, 10s, 7%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.",
    "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.",
    "qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety.",
    "qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal."
  ],
  "models": [
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "qwen/qwen3.5-9b",
      "avg_tps": 118,
      "correctness": 35,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Extensive internal comments and attempts to address multiple registration requirements.",
      "cons": "Incomplete and contradictory code with broken storage logic and many unresolved TODOs.",
      "notes": "Long rambling output with repeated analysis that never reaches a working implementation."
    },
    {
      "key": "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp",
      "avg_tps": 104,
      "correctness": 82,
      "quality": 85,
      "task_understanding": 90,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 85,
      "pros": "Clean array storage, correct once wrapper, and proper off filtering with good example coverage.",
      "cons": "once wrapper is stored under a different reference so user cannot off the original listener.",
      "notes": "Strongest new model with minimal edits needed for production use."
    },
    {
      "key": "google/gemma-4-12b",
      "avg_tps": 79,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Clear structure and correct once wrapper pattern in the final implementation.",
      "cons": "Constructor and once method contain unused and conflicting wrapper code.",
      "notes": "Readable but requires cleanup of dead code before use."
    },
    {
      "key": "qwen/qwen2.5-coder-14b",
      "avg_tps": 74,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise correct once wrapper and clean off filtering with minimal code.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen/qwen3-14b",
      "avg_tps": 74,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Simple and correct once wrapper plus readable example usage.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "Solid implementation nearly identical in quality to the 14B coder variant."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.",
    "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.",
    "qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety.",
    "qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal."
  ],
  "models": [
    {
      "key": "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp",
      "avg_tps": 104,
      "correctness": 82,
      "quality": 85,
      "task_understanding": 90,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 85,
      "pros": "Clean array storage, correct once wrapper, and proper off filtering with good example coverage.",
      "cons": "once wrapper is stored under a different reference so user cannot off the original listener.",
      "notes": "Strongest new model with minimal edits needed for production use."
    },
    {
      "key": "qwen/qwen2.5-coder-14b",
      "avg_tps": 74,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise correct once wrapper and clean off filtering with minimal code.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen/qwen3-14b",
      "avg_tps": 74,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Simple and correct once wrapper plus readable example usage.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "Solid implementation nearly identical in quality to the 14B coder variant."
    },
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "google/gemma-4-12b",
      "avg_tps": 79,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Clear structure and correct once wrapper pattern in the final implementation.",
      "cons": "Constructor and once method contain unused and conflicting wrapper code.",
      "notes": "Readable but requires cleanup of dead code before use."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "qwen/qwen3.5-9b",
      "avg_tps": 118,
      "correctness": 35,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Extensive internal comments and attempts to address multiple registration requirements.",
      "cons": "Incomplete and contradictory code with broken storage logic and many unresolved TODOs.",
      "notes": "Long rambling output with repeated analysis that never reaches a working implementation."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    }
  ]
}

New transcripts:

### microsoft/phi-4

# Phi 4
Model: microsoft/phi-4
Test: Typed Event Emitter
Created: 2026-11-30T13:58:09.442Z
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

Below is a complete implementation of the `TypedEventEmitter` class in TypeScript, following the requirements specified:

```typescript
type ListenerMap<T> = {
  [K in keyof T]?: Array<(payload: T[K]) => void>;
};

class TypedEventEmitter<T> {
  private listeners: ListenerMap<T>;

  constructor() {
    this.listeners = {} as ListenerMap<T>;
  }

  on<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    if (!this.listeners[event]) return;

    const index = this.listeners[event].indexOf(listener);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  once<K extends keyof T>(event: K, listener: (payload: T[K]) => void): void {
    const onceWrapper = ((payload: T[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    }) as (payload: T[K]) => void;

    this.on(event, onceWrapper);
  }

  emit<K extends keyof T>(event: K, payload: T[K]): void {
    if (!this.listeners[event]) return;

    for (const listener of this.listeners[event] || []) {
      listener(payload);
    }
  }
}

// Example usage
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

function onData(payload: { value: number }) {
  console.log(`Data received with value: ${payload.value}`);
}

function onError(payload: { message: string }) {
  console.error(`Error occurred: ${payload.message}`);
}

function onDone() {
  console.log('Operation done.');
}

emitter.on('data', onData);
emitter.on('error', onError);
emitter.once('done', onDone);

emitter.emit('data', { value: 42 }); // Logs: Data received with value: 42
emitter.emit('error', { message: 'Something went wrong' }); // Logs: Error occurred: Something went wrong

// Emit 'done' twice, but listener should only be called once
emitter.emit('done'); // Logs: Operation done.
emitter.emit('done'); // No output for the second emit

// Remove onData and test again
emitter.off('data', onData);
emitter.emit('data', { value: 100 }); // No output since listener was removed
```

### Explanation:
- **Listener Management**: The class uses a map (`listeners`) to keep track of listeners for each event type. Each event maps to an array of functions.
- **Methods**:
  - `on`: Adds a listener function to the specified event.
  - `off`: Removes a specific listener function from the specified event.
  - `once`: Wraps the listener in another function that automatically removes itself after being called once, then registers it with `on`.
  - `emit`: Calls all registered listeners for an event with the provided payload.
- **Edge Cases**:
  - If no listeners are registered for an event, emitting that event does nothing.
  - The same listener can be added multiple times; each instance is handled independently.
  
This implementation fulfills the requirements using TypeScript's generic and type system features to ensure type safety.

76 t/s, 745 tokens, 10s, 7%

### openai/gpt-oss-20b

# GPT-OSS 20B
Model: openai/gpt-oss-20b
Test: Typed Event Emitter
Created: 2026-11-30T13:58:27.262Z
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
/* TypedEventEmitter.ts */

/**
 * A type‑safe event emitter.
 *
 * The generic parameter `E` is a mapping from event names to the payload
 * types that listeners receive when that event is emitted.
 */
export class TypedEventEmitter<E extends Record<string, any>> {
  /* Map of event name → array of listener descriptors. */
  private readonly _listeners = new Map<keyof E, Array<{ original: Function; handler: (payload: any) => void }>>();

  /**
   * Register a listener for the given event.
   */
  on<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    list.push({ original: listener, handler: listener as any });
  }

  /**
   * Remove **one** registration of the supplied listener for the given event.
   *
   * If the same function was registered multiple times, only the first match
   * is removed. Subsequent registrations remain.
   */
  off<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    for (let i = 0; i < list.length; i++) {
      if (list[i].original === listener) {
        list.splice(i, 1);
        break;
      }
    }
  }

  /**
   * Register a one‑shot listener. The listener is invoked the first time
   * the event is emitted and then automatically removed.
   */
  once<K extends keyof E>(event: K, listener: (payload: E[K]) => void): void {
    const list = this._getList(event);
    const wrapper = ((payload: any) => {
      // Invoke the original listener
      listener(payload);
      // Remove *this* registration
      for (let i = 0; i < list.length; i++) {
        if (list[i].handler === wrapper && list[i].original === listener) {
          list.splice(i, 1);
          break;
        }
      }
    }) as any;

    list.push({ original: listener, handler: wrapper });
  }

  /**
   * Emit an event with the supplied payload.
   *
   * If there are no listeners for this event nothing happens.
   */
  emit<K extends keyof E>(event: K, payload: E[K]): void {
    const list = this._getList(event);
    // Make a shallow copy so that modifications during emission
    // (e.g. calling `off` or a once‑listener) don't affect iteration.
    for (const { handler } of [...list]) {
      handler(payload);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Helper methods                                                    */
  /* ------------------------------------------------------------------ */

  /** Retrieve the listener array for an event, creating it if necessary. */
  private _getList<K extends keyof E>(event: K): Array<{ original: Function; handler: (payload: any) => void }> {
    let list = this._listeners.get(event);
    if (!list) {
      list = [];
      this._listeners.set(event, list);
    }
    return list;
  }
}

/* ------------------------------------------------------------------ */
/* Example usage                                                     */
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

function onData(payload: { value: number }) {
  console.log('data:', payload.value);
}
emitter.on('data', onData);

emitter.once('error', err => console.log('once error:', err.message));

emitter.emit('data', { value: 42 });      // → data: 42
emitter.emit('error', { message: 'oops' }); // → once error: oops
emitter.emit('error', { message: 'again' }); // no output (listener removed)

emitter.off('data', onData);
emitter.emit('data', { value: 99 });      // nothing, listener was removed

// The 'done' event carries no payload:
emitter.on('done', () => console.log('finished'));
emitter.emit('done');                     // → finished
```

This file contains a fully‑typed `TypedEventEmitter` class that satisfies all the requested requirements and demonstrates its usage with a sample event map.

107 t/s, 1346 tokens, 13s, 11%

### liquid/lfm2-24b-a2b

# Lfm2 24B A2B
Model: liquid/lfm2-24b-a2b
Test: Typed Event Emitter
Created: 2026-11-30T13:58:39.305Z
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
type Listener<T> = (payload: T) => void;

class TypedEventEmitter<EventsMap> {
  private listeners: {
    [K in keyof EventsMap]?: Listener<EventsMap[K]>[];
  } = {};

  on<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    const evListeners = this.listeners[event];
    if (evListeners) {
      this.listeners[event] = evListeners.filter(l => l !== listener);
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: Listener<EventsMap[K]>): void {
    const onceWrapper = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, onceWrapper);
    };
    this.on(event, onceWrapper);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    const evListeners = this.listeners[event];
    if (evListeners) {
      evListeners.forEach(listener => listener(payload));
    }
  }
}

// Example usage
type MyEvents = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<MyEvents>();

// Register a listener for 'data'
emitter.on('data', (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// Register a one-time listener for 'error'
emitter.once('error', (payload) => {
  console.error(`Error occurred: ${payload.message}`);
});

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Emit 'done' event (no listeners)
emitter.emit('done', {} as any); // TypeScript will complain about the payload type, but this is just for illustration

// Remove the data listener and emit again
emitter.off('data', (payload) => console.log(`This won't be called: ${payload.value}`));
emitter.emit('data', { value: 99 }); // No output expected
```

**Explanation:**
- The class is generic over `EventsMap`, allowing type-safe event handling.
- Each event can have multiple listeners, stored in a map keyed by the event name.
- `on` adds a listener; `off` removes a specific listener.
- `once` wraps the listener so it self-removes after being called once.
- `emit` calls all listeners for an event with the provided payload.
- Example usage demonstrates registering, emitting, and removing listeners.

110 t/s, 703 tokens, 7s, 7%

### lfm2.5-24b-a2b

# LFM2.5 24B A2B
Model: lfm2.5-24b-a2b
Test: Typed Event Emitter
Created: 2026-11-30T14:00:09.283Z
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
 * TypedEventEmitter - A generic typed event emitter.
 *
 * The class is generic over an events map, e.g.:
 *   type Events = { data: { value: number }; error: { message: string } };
 */
class TypedEventEmitter<Events extends Record<string, any>> {
  // Each event key maps to two lists:
  // - regular listeners (invoked on every emit)
  // - once-only listeners (invoked only the first time they are emitted,
  //   then cleared so subsequent emits don't invoke them again)
  private listeners: Map<
    keyof Events,
    {
      regular: Array<(payload: any) => void>;
      once: Array<(payload: any) => void>;
    }
  > = new Map();

  /**
   * Register a listener for an event.
   */
  on<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, { regular: [], once: [] });
    }
    // 'on' registers a long‑lived listener.
    this.listeners.get(event)!.regular.push(listener);
  }

  /**
   * Unregister an exact listener that was previously added with `on`.
   */
  off<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const entry = this.listeners.get(event);
    if (!entry) return;

    // Remove from regular listeners.
    const regIdx = entry.regular.indexOf(listener);
    if (regIdx !== -1) entry.regular.splice(regIdx, 1);

    // Also remove from the once‑list if it exists (e.g., a listener that was
    // registered via `once` but has already fired).
    const onceIdx = entry.once.indexOf(listener);
    if (onceIdx !== -1) entry.once.splice(onceIdx, 1);
  }

  /**
   * Register a one‑shot listener: it will be called only on the next
   * `emit` for this event and then automatically removed.
   */
  once<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const entry = this.listeners.get(event);
    if (!entry) return;
    // Store as a one‑shot listener; `emit` will handle invocation and cleanup.
    entry.once.push(listener);
  }

  /**
   * Emit an event, invoking all regular listeners immediately,
   * then running any once‑only listeners (which are cleared after the call).
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const entry = this.listeners.get(event);
    if (!entry) return; // No registration at all → nothing happens.

    // Regular listeners fire on every emission.
    for (const listener of entry.regular) {
      try {
        listener(payload);
      } catch (err) {
        console.error('Error in event listener:', err);
      }
    }

    // Once‑only listeners: invoke them and then discard the list so they
    // won't be called again.
    if (entry.once.length > 0) {
      for (const listener of entry.once) {
        try {
          listener(payload);
        } catch (err) {
          console.error('Error in event listener:', err);
        }
      }
      // Clear the once list after it has been executed.
      entry.once.length = 0;
    }
  }
}

// ---------------------------------------------------------------------------
// Example usage
// ---------------------------------------------------------------------------

type Events = {
  data: { value: number };
  error: { message: string };
  done: void; // no payload
};

const emitter = new TypedEventEmitter<Events>();

// Register regular listeners with `on`
emitter.on('data', (payload) => console.log('on - data:', payload.value));
emitter.on('error', (payload) => console.error('error:', payload.message));

// Register a one‑shot listener with `once`
emitter.once('done', () => console.log('once done listener executed'));

// Emit some events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });

// Demonstrate `off` – remove a listener registered via `on`
const dataListener = (payload: { value: number }) => console.log(
  'This should NOT be printed after off',
  payload.value
);
emitter.on('data', dataListener);
emitter.off('data', dataListener); // removes the exact function reference

// Emit again – no listeners for `data` any more, so nothing happens.
emitter.emit('data', { value: 100 });

// Finally emit a done event (once‑only listener fires once)
emitter.emit('done', {} as any);
```

**Explanation of design choices**

- **Typed generics**: The class is generic over `Events`, allowing each method to be called with the correct payload type. Inside, listeners are stored under keys that belong to `keyof Events`.
- **Separate listener collections**: Regular listeners and once‑only listeners are kept in distinct arrays (`regular` vs. `once`).  
  - `on` → pushes into `regular`.  
  - `once` → pushes into `once`.  
  - `emit` runs all regular listeners every time, invokes the one‑shot listeners exactly once, and then clears them.
- **Exact removal with `off`**: Since we store actual function references (`push`/`splice` by index), passing the same reference removes only that exact registration. The method also checks the `once` list so that an off on a one‑time listener works as expected.
- **No external libraries**: Pure TypeScript, using only built‑in language features.

The example at the bottom demonstrates:
1. Using `on`, `once`, and `emit`.
2. Removing a listener with `off`.
3. Verifying that once‑only listeners fire only on their first emit.

93 t/s, 7831 tokens, 84s, 50%

### google/gemma-4-26b-a4b-qat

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

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding. The five additional large models (phi-4, gpt-oss-20b, lfm2 variants, gemma-26b) produced stronger scaffolding overall with fewer syntax issues but still exhibited once reference and void-payload handling problems.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.",
    "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling.",
    "gpt-oss-20b and phi-4 gave the strongest implementations among the newest large models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.",
    "qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models.",
    "phi-4 and gpt-oss-20b reduce edit time the most among the five newest large models."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety.",
    "qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal.",
    "gpt-oss-20b used descriptor objects to preserve original listener references."
  ],
  "models": [
    {
      "key": "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp",
      "avg_tps": 104,
      "correctness": 82,
      "quality": 85,
      "task_understanding": 90,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 85,
      "pros": "Clean array storage, correct once wrapper, and proper off filtering with good example coverage.",
      "cons": "once wrapper is stored under a different reference so user cannot off the original listener.",
      "notes": "Strongest new model with minimal edits needed for production use."
    },
    {
      "key": "qwen/qwen2.5-coder-14b",
      "avg_tps": 74,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise correct once wrapper and clean off filtering with minimal code.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen/qwen3-14b",
      "avg_tps": 74,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Simple and correct once wrapper plus readable example usage.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "Solid implementation nearly identical in quality to the 14B coder variant."
    },
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "google/gemma-4-12b",
      "avg_tps": 79,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Clear structure and correct once wrapper pattern in the final implementation.",
      "cons": "Constructor and once method contain unused and conflicting wrapper code.",
      "notes": "Readable but requires cleanup of dead code before use."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "qwen/qwen3.5-9b",
      "avg_tps": 118,
      "correctness": 35,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Extensive internal comments and attempts to address multiple registration requirements.",
      "cons": "Incomplete and contradictory code with broken storage logic and many unresolved TODOs.",
      "notes": "Long rambling output with repeated analysis that never reaches a working implementation."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "microsoft/phi-4",
      "avg_tps": 76,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 88,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 82,
      "pros": "Clean once wrapper and readable structure with correct off by reference.",
      "cons": "Example emit for done event omits the required payload argument.",
      "notes": "Strong implementation among new large models with only minor example fixes needed."
    },
    {
      "key": "openai/gpt-oss-20b",
      "avg_tps": 107,
      "correctness": 85,
      "quality": 88,
      "task_understanding": 90,
      "instruction_following": 88,
      "usefulness": 85,
      "faithfulness": 85,
      "pros": "Uses descriptor objects to preserve original listener references for reliable off and once.",
      "cons": "Example once registration for error uses inline arrow that cannot be removed later.",
      "notes": "Highest quality new output with minimal edits required."
    },
    {
      "key": "liquid/lfm2-24b-a2b",
      "avg_tps": 110,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage and correct once wrapper pattern.",
      "cons": "Example uses {} as any for done void payload and anonymous off call.",
      "notes": "Readable but requires payload and reference fixes."
    },
    {
      "key": "lfm2.5-24b-a2b",
      "avg_tps": 93,
      "correctness": 60,
      "quality": 65,
      "task_understanding": 70,
      "instruction_following": 65,
      "usefulness": 62,
      "faithfulness": 68,
      "pros": "Separates regular and once listeners with safe emit copy.",
      "cons": "once does not create entry if event unregistered and off may miss once listeners.",
      "notes": "Long output with extra comments but once registration logic is incomplete."
    },
    {
      "key": "google/gemma-4-26b-a4b-qat",
      "avg_tps": 53,
      "correctness": 50,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Uses Set for O(1) removal and attaches original to wrapper.",
      "cons": "once wrapper calls off before listener and example uses undefined as any hacks for void.",
      "notes": "Longer generation time with readable comments but order and type issues remain."
    }
  ]
}

## User

## Model Evaluation Instructions

Score these local model results. Return one JSON object and nothing else. No markdown, no code fence, and no text before or after the JSON.

The object has these fields:

- summary: one short paragraph on the test and the overall findings.
- takeaways: an array of short sentences on the main patterns.
- practical: an array of short sentences on what the scores mean for real use, including speed versus edit time.
- notes: an array of short sentences for extra observations.
- models: an array with one object per model.

Each object in models has these fields only:

- key: the exact model key from the ### header. Copy it unchanged.
- avg_tps: the tokens per second shown for that model. Keep the existing value for a model already in the table.
- correctness: integer 0–100, or null if the model did not answer.
- quality: integer 0–100, or null. Readability, structure, clarity, and how easy the result is to use or edit.
- task_understanding: integer 0–100, or null. Did it grasp the goal and what was asked.
- instruction_following: integer 0–100, or null. Did it obey the format, constraints, and extra notes.
- usefulness: integer 0–100, or null. How practical the result is.
- faithfulness: integer 0–100, or null. Did it stick to the requested constraints, format, tools, or style.
- pros: one short sentence on the main strength.
- cons: one short sentence on the main problem.
- notes: one short factual sentence. Include invented details or anything that affects real use.

Scoring scale:

- 0–19: broken, unusable
- 20–39: poor, mostly unusable, near rewrite
- 40–59: fair, usable with heavy edits
- 60–79: good, solid scaffolding, light-to-moderate edits
- 80–89: strong, high quality, minor edits
- 90–100: excellent, near ready

Stay consistent. Do not heavily penalize a smaller model only for being smaller. Judge whether the output is useful and can be edited quickly. If the model lacked a full schema or full context, note a reasonable assumption and do not heavily penalize it. Use null for a question the model skipped. Do not invent a score.

A current results table may be included. Keep every model already in that table. Add every new model from this batch. You may revise an earlier score after seeing the new results. Do not drop a model. The order of models does not matter.

Example shape:

{
  "summary": "",
  "takeaways": [],
  "practical": [],
  "notes": [],
  "models": [
    {
      "key": "model-key",
      "avg_tps": 0,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "",
      "cons": "",
      "notes": ""
    }
  ]
}

---

Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.

Current results JSON:

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding. The five additional large models (phi-4, gpt-oss-20b, lfm2 variants, gemma-26b) produced stronger scaffolding overall with fewer syntax issues but still exhibited once reference and void-payload handling problems.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.",
    "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling.",
    "gpt-oss-20b and phi-4 gave the strongest implementations among the newest large models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.",
    "qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models.",
    "phi-4 and gpt-oss-20b reduce edit time the most among the five newest large models."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety.",
    "qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal.",
    "gpt-oss-20b used descriptor objects to preserve original listener references."
  ],
  "models": [
    {
      "key": "openai/gpt-oss-20b",
      "avg_tps": 107,
      "correctness": 85,
      "quality": 88,
      "task_understanding": 90,
      "instruction_following": 88,
      "usefulness": 85,
      "faithfulness": 85,
      "pros": "Uses descriptor objects to preserve original listener references for reliable off and once.",
      "cons": "Example once registration for error uses inline arrow that cannot be removed later.",
      "notes": "Highest quality new output with minimal edits required."
    },
    {
      "key": "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp",
      "avg_tps": 104,
      "correctness": 82,
      "quality": 85,
      "task_understanding": 90,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 85,
      "pros": "Clean array storage, correct once wrapper, and proper off filtering with good example coverage.",
      "cons": "once wrapper is stored under a different reference so user cannot off the original listener.",
      "notes": "Strongest new model with minimal edits needed for production use."
    },
    {
      "key": "microsoft/phi-4",
      "avg_tps": 76,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 88,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 82,
      "pros": "Clean once wrapper and readable structure with correct off by reference.",
      "cons": "Example emit for done event omits the required payload argument.",
      "notes": "Strong implementation among new large models with only minor example fixes needed."
    },
    {
      "key": "qwen/qwen2.5-coder-14b",
      "avg_tps": 74,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise correct once wrapper and clean off filtering with minimal code.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen/qwen3-14b",
      "avg_tps": 74,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Simple and correct once wrapper plus readable example usage.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "Solid implementation nearly identical in quality to the 14B coder variant."
    },
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "liquid/lfm2-24b-a2b",
      "avg_tps": 110,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage and correct once wrapper pattern.",
      "cons": "Example uses {} as any for done void payload and anonymous off call.",
      "notes": "Readable but requires payload and reference fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "lfm2.5-24b-a2b",
      "avg_tps": 93,
      "correctness": 60,
      "quality": 65,
      "task_understanding": 70,
      "instruction_following": 65,
      "usefulness": 62,
      "faithfulness": 68,
      "pros": "Separates regular and once listeners with safe emit copy.",
      "cons": "once does not create entry if event unregistered and off may miss once listeners.",
      "notes": "Long output with extra comments but once registration logic is incomplete."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "google/gemma-4-12b",
      "avg_tps": 79,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Clear structure and correct once wrapper pattern in the final implementation.",
      "cons": "Constructor and once method contain unused and conflicting wrapper code.",
      "notes": "Readable but requires cleanup of dead code before use."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "google/gemma-4-26b-a4b-qat",
      "avg_tps": 53,
      "correctness": 50,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Uses Set for O(1) removal and attaches original to wrapper.",
      "cons": "once wrapper calls off before listener and example uses undefined as any hacks for void.",
      "notes": "Longer generation time with readable comments but order and type issues remain."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "qwen/qwen3.5-9b",
      "avg_tps": 118,
      "correctness": 35,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Extensive internal comments and attempts to address multiple registration requirements.",
      "cons": "Incomplete and contradictory code with broken storage logic and many unresolved TODOs.",
      "notes": "Long rambling output with repeated analysis that never reaches a working implementation."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    }
  ]
}

New transcripts:

### qwen/qwen3.8-27b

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

### unsloth/qwen3.8-27b

# Qwen3.8 27B UD
Model: unsloth/qwen3.8-27b
Test: Typed Event Emitter
Created: 2026-11-30T14:02:32.583Z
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
 * TypedEventEmitter - A generic, type-safe event emitter.
 */
class TypedEventEmitter<Events extends Record<string | symbol, any>> {
  private listeners: Map<keyof Events, Array<(payload: any) => void>>;

  constructor() {
    this.listeners = new Map();
  }

  /**
   * Register a listener for the given event.
   */
  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    const list = this.listeners.get(event)!;
    // Store the listener as a generic function to avoid type issues internally
    list.push(listener as (payload: any) => void);
  }

  /**
   * Remove a specific listener for the given event.
   */
  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const idx = list.indexOf(listener as (payload: any) => void);
    if (idx !== -1) {
      list.splice(idx, 1);
    }
  }

  /**
   * Register a listener that will be called only once for the given event.
   */
  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const self = this;
    const wrapper = function (this: any, payload: any) {
      // Remove the wrapper before calling the original listener
      self.off(event, wrapper as unknown as (payload: Events[K]) => void);
      (listener as (payload: any) => void)(payload);
    };
    this.on(event, wrapper as unknown as (payload: Events[K]) => void);
  }

  /**
   * Emit an event with the given payload.
   */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const list = this.listeners.get(event);
    if (!list || list.length === 0) return;
    // Copy the array to avoid issues if listeners modify the list during emission
    const snapshot = [...list];
    for (const listener of snapshot) {
      (listener as (payload: any) => void)(payload);
    }
  }
}

// Example usage with the sample event map
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

const emitter = new TypedEventEmitter<Events>();

// Register a persistent listener for 'data' events
emitter.on('data', (payload) => {
  console.log(`Received data: ${payload.value}`);
});

// Register a one-time listener for 'error' events
emitter.once('error', (payload) => {
  console.log(`First error only: ${payload.message}`);
});

// Emit a data event - should trigger the 'data' listener
emitter.emit('data', { value: 42 });

// Emit an error event - should trigger the once listener
emitter.emit('error', { message: "Something went wrong" });

// Emit another error event - the once listener should NOT be triggered again
emitter.emit('error', { message: "Another error" });

// Register a listener for 'done' and then remove it before emitting
const doneListener = (payload: void) => {
  console.log("Done!");
};
emitter.on('done', doneListener);
emitter.off('done', doneListener); // Remove the listener

// Emit 'done' - should do nothing since the listener was removed
emitter.emit('done');

console.log("--- All examples completed ---");
```

15 t/s, 850 tokens, 59s, 8%

### qwen/qwen3-coder-30b

# Qwen3 Coder 30B
Model: qwen/qwen3-coder-30b
Test: Typed Event Emitter
Created: 2026-11-30T14:02:53.788Z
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
  data: { value: number };
  error: { message: string };
  done: void;
};

class TypedEventEmitter<EventsMap> {
  private listeners: Map<keyof EventsMap, Array<(payload: EventsMap[keyof EventsMap]) => void>> = new Map();

  on<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners.has(event)) {
      return;
    }
    const eventListeners = this.listeners.get(event)!;
    const index = eventListeners.indexOf(listener as (payload: EventsMap[keyof EventsMap]) => void);
    if (index !== -1) {
      eventListeners.splice(index, 1);
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const onceListener = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, onceListener as (payload: EventsMap[keyof EventsMap]) => void);
    };
    this.on(event, onceListener);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    if (!this.listeners.has(event)) {
      return;
    }
    // Create a copy of the listeners array to avoid issues if listeners are removed during emission
    const eventListeners = [...this.listeners.get(event)!];
    for (const listener of eventListeners) {
      listener(payload);
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

const dataHandler = (payload: { value: number }) => {
  console.log('Data received:', payload.value);
};

const errorHandler = (payload: { message: string }) => {
  console.log('Error occurred:', payload.message);
};

const doneHandler = () => {
  console.log('Operation completed');
};

// Register listeners
emitter.on('data', dataHandler);
emitter.on('error', errorHandler);
emitter.on('done', doneHandler);

// Emit events
emitter.emit('data', { value: 42 });
emitter.emit('error', { message: 'Something went wrong' });
emitter.emit('done', undefined as void);

// Register a once listener
emitter.once('data', (payload) => {
  console.log('This will only be called once:', payload.value);
});

// Emit the same event twice - once handler should only trigger once
emitter.emit('data', { value: 100 });
emitter.emit('data', { value: 200 });

// Remove a listener
emitter.off('error', errorHandler);
emitter.emit('error', { message: 'This error will not be handled' });

console.log('Example completed');
```

50 t/s, 642 tokens, 13s, 6%

### qwen2.5-coder-32b-instruct

# Qwen2.5 Coder 32B Instruct
Model: qwen2.5-coder-32b-instruct
Test: Typed Event Emitter
Created: 2026-11-30T14:04:49.055Z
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

class TypedEventEmitter<EventsMap> {
  private listeners: { [K in keyof EventsMap]?: Array<(payload: EventsMap[K]) => void> } = {};

  on<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]?.push(listener);
  }

  off<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const listenersArray = this.listeners[event];
    if (listenersArray) {
      const index = listenersArray.indexOf(listener);
      if (index !== -1) {
        listenersArray.splice(index, 1);
      }
    }
  }

  once<K extends keyof EventsMap>(event: K, listener: (payload: EventsMap[K]) => void): void {
    const wrappedListener = (payload: EventsMap[K]) => {
      listener(payload);
      this.off(event, wrappedListener);
    };
    this.on(event, wrappedListener);
  }

  emit<K extends keyof EventsMap>(event: K, payload: EventsMap[K]): void {
    const listenersArray = this.listeners[event];
    if (listenersArray) {
      listenersArray.forEach(listener => listener(payload));
    }
  }
}

// Example usage
const emitter = new TypedEventEmitter<Events>();

emitter.on('data', (payload) => console.log(`Received data: ${payload.value}`));
emitter.once('done', () => console.log('Process is done'));

emitter.emit('data', { value: 42 }); // Output: Received data: 42
emitter.emit('done');               // Output: Process is done

const errorListener = (err) => console.error(`Error: ${err.message}`);
emitter.on('error', errorListener);
emitter.emit('error', { message: 'Something went wrong' }); // Output: Error: Something went wrong

emitter.off('data', () => console.log(`Received data: ${payload.value}`)); // No effect, listener not matched
emitter.off('error', errorListener); // Removes the specific error listener
emitter.emit('error', { message: 'Another error' }); // No output, listener was removed

emitter.emit('done');               // No output, once listener was already called and removed
```

This TypeScript file defines a `TypedEventEmitter` class that manages event listeners with type safety. It includes methods to add (`on`, `once`), remove (`off`), and trigger (`emit`) events, adhering to the specified requirements and demonstrating usage with example code.

6 t/s, 587 tokens, 106s, 6%

### qwen/qwen3.6-35b-a3b

# Qwen3.6 35B A3B
Model: qwen/qwen3.6-35b-a3b
Test: Typed Event Emitter
Created: 2026-11-30T14:05:25.603Z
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

// Sample event map for demonstration
type Events = {
  data: { value: number };
  error: { message: string };
  done: void;
};

// Generic event map type
type EventMap = Record<string, unknown>;

// Internal listener representation
type ListenerEntry<Payload> = {
  listener: (payload: Payload) => void;
  once: boolean;
};

class TypedEventEmitter<Events extends EventMap> {
  private listeners: {
    [K in keyof Events]?: ListenerEntry<Events[K]>[];
  } = {};

  on<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push({ listener, once: false });
  }

  off<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    const eventListeners = this.listeners[event];
    if (!eventListeners) return;

    // Remove only the exact listener function, regardless of once flag
    const index = eventListeners.findIndex(
      (entry) => entry.listener === listener
    );
    if (index !== -1) {
      eventListeners.splice(index, 1);
    }
  }

  once<K extends keyof Events>(
    event: K,
    listener: (payload: Events[K]) => void
  ): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push({ listener, once: true });
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const eventListeners = this.listeners[event];
    if (!eventListeners || eventListeners.length === 0) return;

    // Collect listeners to call, filtering out any that were triggered by once and need removal
    const listenersToCall: ListenerEntry<Events[K]>[] = [];
    const indicesToRemove: number[] = [];

    for (let i = 0; i < eventListeners.length; i++) {
      const entry = eventListeners[i];
      if (entry.once) {
        // Mark for removal after calling
        indicesToRemove.push(i);
      }
      listenersToCall.push(entry);
    }

    // Call all listeners
    for (const entry of listenersToCall) {
      entry.listener(payload);
    }

    // Remove once listeners in reverse order to preserve indices
    for (let i = indicesToRemove.length - 1; i >= 0; i--) {
      eventListeners.splice(indicesToRemove[i], 1);
    }
  }
}

// --- Example Usage ---

// Create an instance typed with our Events map
const emitter = new TypedEventEmitter<Events>();

// Register an 'on' listener for 'data'
emitter.on("data", (payload) => {
  console.log("data listener:", payload);
});

// Register a 'once' listener for 'data'
emitter.once("data", (payload) => {
  console.log("once data listener:", payload);
});

// Register an 'on' listener for 'error'
emitter.on("error", (payload) => {
  console.log("error listener:", payload);
});

// Emit 'data' event - both on and once listeners should fire
console.log("Emitting data with value 42:");
emitter.emit("data", { value: 42 });

// Emit 'data' event again - only the 'on' listener should fire (once listener was removed)
console.log("\nEmitting data with value 99:");
emitter.emit("data", { value: 99 });

// Remove the 'on' listener for 'data'
emitter.off("data", (payload) => {
  console.log("data listener:", payload);
});

// Emit 'data' event again - no listeners should fire
console.log("\nEmitting data with value 7 after removing listener:");
emitter.emit("data", { value: 7 });

// Emit 'error' event
console.log("\nEmitting error:");
emitter.emit("error", { message: "Something went wrong" });

// Emit 'done' event (void payload)
console.log("\nEmitting done:");
emitter.emit("done", undefined);
```

42 t/s, 1003 tokens, 25s, 8%

## Assistant

{
  "summary": "Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding. The five additional large models (phi-4, gpt-oss-20b, lfm2 variants, gemma-26b) produced stronger scaffolding overall with fewer syntax issues but still exhibited once reference and void-payload handling problems. The newest 27B-35B Qwen variants deliver high-quality scaffolding with minor once reference and void handling issues.",
  "takeaways": [
    "Larger models in the set produced better-structured code with fewer syntax errors.",
    "No model delivered a fully correct implementation of once and multiple-listener handling.",
    "Speed was high across all runs but did not correlate with code quality.",
    "VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.",
    "qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.",
    "mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.",
    "ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.",
    "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling.",
    "gpt-oss-20b and phi-4 gave the strongest implementations among the newest large models.",
    "qwen3-coder-30b and qwen3.6-35b-a3b produced the strongest implementations among the newest 27B-35B models."
  ],
  "practical": [
    "All outputs require moderate to heavy edits before use; none are production-ready.",
    "Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.",
    "1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.",
    "2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.",
    "7B coder model reduces edit time further but still needs payload and once reference fixes.",
    "mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.",
    "ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.",
    "qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models.",
    "phi-4 and gpt-oss-20b reduce edit time the most among the five newest large models.",
    "qwen3-coder-30b and qwen3.8-27b reduce edit time the most among the newest 27B-35B models."
  ],
  "notes": [
    "All models ignored the exact event map example in the prompt.",
    "None handled the 'done: void' case correctly.",
    "Newer models still struggle with exact listener identity in off/once.",
    "falcon-h1r-7b produced no usable code despite long generation time.",
    "mamba-codestral used correct once wrapper but example off call was invalid.",
    "New 9B models vary widely in once correctness and type safety.",
    "qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal.",
    "gpt-oss-20b used descriptor objects to preserve original listener references.",
    "qwen3-coder-30b once wrapper removal uses incorrect cast preventing exact off."
  ],
  "models": [
    {
      "key": "openai/gpt-oss-20b",
      "avg_tps": 107,
      "correctness": 85,
      "quality": 88,
      "task_understanding": 90,
      "instruction_following": 88,
      "usefulness": 85,
      "faithfulness": 85,
      "pros": "Uses descriptor objects to preserve original listener references for reliable off and once.",
      "cons": "Example once registration for error uses inline arrow that cannot be removed later.",
      "notes": "Highest quality new output with minimal edits required."
    },
    {
      "key": "qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp",
      "avg_tps": 104,
      "correctness": 82,
      "quality": 85,
      "task_understanding": 90,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 85,
      "pros": "Clean array storage, correct once wrapper, and proper off filtering with good example coverage.",
      "cons": "once wrapper is stored under a different reference so user cannot off the original listener.",
      "notes": "Strongest new model with minimal edits needed for production use."
    },
    {
      "key": "microsoft/phi-4",
      "avg_tps": 76,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 88,
      "instruction_following": 85,
      "usefulness": 80,
      "faithfulness": 82,
      "pros": "Clean once wrapper and readable structure with correct off by reference.",
      "cons": "Example emit for done event omits the required payload argument.",
      "notes": "Strong implementation among new large models with only minor example fixes needed."
    },
    {
      "key": "qwen/qwen2.5-coder-14b",
      "avg_tps": 74,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise correct once wrapper and clean off filtering with minimal code.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen/qwen3-14b",
      "avg_tps": 74,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Simple and correct once wrapper plus readable example usage.",
      "cons": "Example off call uses anonymous function that will never match registered listener.",
      "notes": "Solid implementation nearly identical in quality to the 14B coder variant."
    },
    {
      "key": "qwen2.5-coder-7b-instruct",
      "avg_tps": 141,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 80,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "once correctly uses a wrapped listener that removes itself.",
      "cons": "done emit in example is missing the required void payload argument.",
      "notes": "Cleanest and most correct implementation among the new batch."
    },
    {
      "key": "ministral-3-8b-instruct-2512",
      "avg_tps": 123,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Uses Map/Set with clean once wrapper and proper void handling in example.",
      "cons": "once wrapper cast and example off calls use anonymous functions.",
      "notes": "Strongest new model with good structure and moderate edit needs."
    },
    {
      "key": "mamba-codestral-7b-v0.1",
      "avg_tps": 147,
      "correctness": 70,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "once correctly wraps listener and removes via off reference.",
      "cons": "example off call passes an anonymous function instead of registered listener.",
      "notes": "Clean implementation with proper once handling among new 7B models."
    },
    {
      "key": "lfm2.5-vl-3b",
      "avg_tps": 280,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 75,
      "usefulness": 75,
      "faithfulness": 80,
      "pros": "Correct wrapper pattern for once listener removal.",
      "cons": "Example has payload type mismatch on error and done events.",
      "notes": "Shortest output among new models yet most functional once logic."
    },
    {
      "key": "essentialai/rnj-1",
      "avg_tps": 124,
      "correctness": 68,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage with correct indexOf off and clean once wrapper.",
      "cons": "Example omits payload on done emit and uses anonymous off calls.",
      "notes": "Compact and readable but needs once reference fixes."
    },
    {
      "key": "qwen2.5-coder-1.5b-instruct",
      "avg_tps": 285,
      "correctness": 65,
      "quality": 75,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Clean code style and good JSDoc comments.",
      "cons": "once still calls off with wrong reference.",
      "notes": "Slowest but highest readability."
    },
    {
      "key": "deepseek-coder-6.7b-instruct",
      "avg_tps": 135,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "once wrapper attempts self-removal and example is concise.",
      "cons": "once signature and cast mismatch prevent correct typing and removal.",
      "notes": "Good base structure but requires once and type fixes."
    },
    {
      "key": "liquid/lfm2-24b-a2b",
      "avg_tps": 110,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 70,
      "usefulness": 68,
      "faithfulness": 72,
      "pros": "Simple array storage and correct once wrapper pattern.",
      "cons": "Example uses {} as any for done void payload and anonymous off call.",
      "notes": "Readable but requires payload and reference fixes."
    },
    {
      "key": "lfm2.5-1.2b-instruct",
      "avg_tps": 556,
      "correctness": 60,
      "quality": 70,
      "task_understanding": 75,
      "instruction_following": 65,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Proper Map of arrays and correct on/off/emit logic.",
      "cons": "once implementation is incorrect and example has type mismatches.",
      "notes": "Best structural quality among the batch."
    },
    {
      "key": "lfm2.5-24b-a2b",
      "avg_tps": 93,
      "correctness": 60,
      "quality": 65,
      "task_understanding": 70,
      "instruction_following": 65,
      "usefulness": 62,
      "faithfulness": 68,
      "pros": "Separates regular and once listeners with safe emit copy.",
      "cons": "once does not create entry if event unregistered and off may miss once listeners.",
      "notes": "Long output with extra comments but once registration logic is incomplete."
    },
    {
      "key": "falcon-h1-7b-instruct",
      "avg_tps": 102,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once correctly wraps and removes itself after first call.",
      "cons": "off uses indexOf on potentially undefined array and done emit lacks payload.",
      "notes": "Includes a separate explanation section after the code."
    },
    {
      "key": "google/gemma-4-12b",
      "avg_tps": 79,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Clear structure and correct once wrapper pattern in the final implementation.",
      "cons": "Constructor and once method contain unused and conflicting wrapper code.",
      "notes": "Readable but requires cleanup of dead code before use."
    },
    {
      "key": "granite-4.1-8b",
      "avg_tps": 121,
      "correctness": 55,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "once calls listener then offs the wrapper after emit.",
      "cons": "off uses indexOf on wrapped listener instead of original causing removal failure.",
      "notes": "Includes helpful comments and final console log in example."
    },
    {
      "key": "ornith-1.5-9b",
      "avg_tps": 174,
      "correctness": 50,
      "quality": 65,
      "task_understanding": 75,
      "instruction_following": 60,
      "usefulness": 52,
      "faithfulness": 55,
      "pros": "Good array storage, strict === off, and safe emit copy.",
      "cons": "once wrapper creates new function so removal never matches.",
      "notes": "Readable code but once is non-functional."
    },
    {
      "key": "google/gemma-4-26b-a4b-qat",
      "avg_tps": 53,
      "correctness": 50,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 55,
      "faithfulness": 60,
      "pros": "Uses Set for O(1) removal and attaches original to wrapper.",
      "cons": "once wrapper calls off before listener and example uses undefined as any hacks for void.",
      "notes": "Longer generation time with readable comments but order and type issues remain."
    },
    {
      "key": "qwen3.5-4b",
      "avg_tps": 173,
      "correctness": 45,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 55,
      "usefulness": 50,
      "faithfulness": 50,
      "pros": "Uses Set storage and includes extra helper methods.",
      "cons": "once wrapper offs the wrong listener reference and example has invalid event map syntax.",
      "notes": "Extra methods like getListenerCount are present but not requested."
    },
    {
      "key": "ministral-3-3b-instruct-2512",
      "avg_tps": 229,
      "correctness": 45,
      "quality": 55,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 50,
      "faithfulness": 55,
      "pros": "Uses Set for listener storage which is efficient.",
      "cons": "once and off implementations contain type and binding errors.",
      "notes": "Example usage section demonstrates incorrect off calls."
    },
    {
      "key": "google/gemma-4-e4b",
      "avg_tps": 142,
      "correctness": 40,
      "quality": 55,
      "task_understanding": 70,
      "instruction_following": 45,
      "usefulness": 45,
      "faithfulness": 50,
      "pros": "Detailed comments and extensive example usage section.",
      "cons": "once stores flag but removal logic uses index from copied array causing incorrect removal.",
      "notes": "Overly complex internal tuple storage increases edit effort."
    },
    {
      "key": "nvidia_nvidia-nemotron-nano-9b-v2",
      "avg_tps": 102,
      "correctness": 40,
      "quality": 50,
      "task_understanding": 65,
      "instruction_following": 50,
      "usefulness": 42,
      "faithfulness": 45,
      "pros": "Separates once and regular listeners with clear emit logic.",
      "cons": "once does not wrap for exact removal and off uses anonymous functions.",
      "notes": "Long generation time with incomplete once handling."
    },
    {
      "key": "lfm2.5-2.6b",
      "avg_tps": 279,
      "correctness": 35,
      "quality": 60,
      "task_understanding": 70,
      "instruction_following": 50,
      "usefulness": 40,
      "faithfulness": 55,
      "pros": "Good comments and readable structure.",
      "cons": "once immediately removes listener so never fires.",
      "notes": "Example contains invalid generic syntax on method calls."
    },
    {
      "key": "qwen/qwen3.5-9b",
      "avg_tps": 118,
      "correctness": 35,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Extensive internal comments and attempts to address multiple registration requirements.",
      "cons": "Incomplete and contradictory code with broken storage logic and many unresolved TODOs.",
      "notes": "Long rambling output with repeated analysis that never reaches a working implementation."
    },
    {
      "key": "deepseek-v4-pro-qwen3.5-9b-uncensored-heretic",
      "avg_tps": 190,
      "correctness": 35,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 45,
      "usefulness": 35,
      "faithfulness": 40,
      "pros": "Includes comments and attempts once self-removal.",
      "cons": "Broken class generic, listener keying via toString, and unsafe casts.",
      "notes": "Long output with many type and removal bugs."
    },
    {
      "key": "google/gemma-4-e2b",
      "avg_tps": 207,
      "correctness": 30,
      "quality": 45,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 35,
      "pros": "Clear comments and structured listener storage.",
      "cons": "once implementation clears all listeners and replaces with broken single-use handler.",
      "notes": "Listener typing uses internal type alias that is never properly defined."
    },
    {
      "key": "ministral-3-3b-reasoning-2512",
      "avg_tps": 210,
      "correctness": 30,
      "quality": 40,
      "task_understanding": 60,
      "instruction_following": 40,
      "usefulness": 35,
      "faithfulness": 45,
      "pros": "Includes detailed explanation after the code.",
      "cons": "Listener array typing is invalid and once casts are unsafe.",
      "notes": "Event map defined as value instead of type in example."
    },
    {
      "key": "lfm2.5-8b-a1b",
      "avg_tps": 375,
      "correctness": 25,
      "quality": 35,
      "task_understanding": 55,
      "instruction_following": 30,
      "usefulness": 25,
      "faithfulness": 35,
      "pros": "Uses Map and Set for storage with readable JSDoc.",
      "cons": "once never removes listener and example contains multiple syntax errors.",
      "notes": "Fastest new model but implementation is non-functional."
    },
    {
      "key": "lfm2.5-1.2b-thinking",
      "avg_tps": 497,
      "correctness": 20,
      "quality": 25,
      "task_understanding": 40,
      "instruction_following": 30,
      "usefulness": 20,
      "faithfulness": 25,
      "pros": "Longer output with more comments.",
      "cons": "Incorrect types and broken listener management.",
      "notes": "Long generation time relative to other models."
    },
    {
      "key": "nvidia/nemotron-3-nano-4b",
      "avg_tps": 222,
      "correctness": 15,
      "quality": 30,
      "task_understanding": 50,
      "instruction_following": 25,
      "usefulness": 20,
      "faithfulness": 30,
      "pros": "Attempts uid tracking for duplicate listeners.",
      "cons": "uid logic is broken in both off and once making removal impossible.",
      "notes": "Longest generation time and most convoluted implementation."
    },
    {
      "key": "lfm2.5-350m",
      "avg_tps": 841,
      "correctness": 15,
      "quality": 20,
      "task_understanding": 35,
      "instruction_following": 25,
      "usefulness": 15,
      "faithfulness": 20,
      "pros": "Includes example usage section.",
      "cons": "Severe type and syntax errors throughout.",
      "notes": "Output is shorter but still broken."
    },
    {
      "key": "lfm2.5-230m",
      "avg_tps": 1046,
      "correctness": 10,
      "quality": 15,
      "task_understanding": 30,
      "instruction_following": 20,
      "usefulness": 10,
      "faithfulness": 15,
      "pros": "Extremely fast generation.",
      "cons": "Implementation is non-functional with broken Map usage and missing logic.",
      "notes": "Code would require complete rewrite."
    },
    {
      "key": "falcon-h1r-7b",
      "avg_tps": 98,
      "correctness": 0,
      "quality": 0,
      "task_understanding": 0,
      "instruction_following": 0,
      "usefulness": 0,
      "faithfulness": 0,
      "pros": "Extremely long generation time.",
      "cons": "Produced no code output at all.",
      "notes": "Model timed out or failed to respond with any implementation."
    },
    {
      "key": "qwen/qwen3.8-27b",
      "avg_tps": 19,
      "correctness": 72,
      "quality": 78,
      "task_understanding": 85,
      "instruction_following": 78,
      "usefulness": 72,
      "faithfulness": 78,
      "pros": "Clean Map storage and correct once wrapper pattern with readable example.",
      "cons": "once wrapper off cast prevents exact listener removal and done emit uses undefined.",
      "notes": "Solid large model scaffolding with moderate once reference fixes needed."
    },
    {
      "key": "unsloth/qwen3.8-27b",
      "avg_tps": 15,
      "correctness": 70,
      "quality": 75,
      "task_understanding": 82,
      "instruction_following": 75,
      "usefulness": 70,
      "faithfulness": 75,
      "pros": "Good JSDoc and correct once wrapper self-removal logic.",
      "cons": "once wrapper uses unknown cast and example off uses anonymous function.",
      "notes": "Readable structure but requires once reference and void payload fixes."
    },
    {
      "key": "qwen/qwen3-coder-30b",
      "avg_tps": 50,
      "correctness": 78,
      "quality": 82,
      "task_understanding": 88,
      "instruction_following": 80,
      "usefulness": 78,
      "faithfulness": 80,
      "pros": "Concise once wrapper and clean off filtering with minimal code.",
      "cons": "once wrapper removal uses incorrect cast preventing exact off match.",
      "notes": "High quality scaffolding with very light edits required."
    },
    {
      "key": "qwen2.5-coder-32b-instruct",
      "avg_tps": 6,
      "correctness": 65,
      "quality": 70,
      "task_understanding": 80,
      "instruction_following": 70,
      "usefulness": 65,
      "faithfulness": 70,
      "pros": "Simple object storage and correct once wrapper pattern.",
      "cons": "Example off call uses anonymous function and done emit lacks payload.",
      "notes": "Readable but slower generation and needs once reference fixes."
    },
    {
      "key": "qwen/qwen3.6-35b-a3b",
      "avg_tps": 42,
      "correctness": 75,
      "quality": 80,
      "task_understanding": 85,
      "instruction_following": 78,
      "usefulness": 75,
      "faithfulness": 78,
      "pros": "Uses listener entry objects with once flag and safe removal logic.",
      "cons": "once stores flag but removal still relies on exact listener reference match.",
      "notes": "Strong implementation among newest large models with minor example fixes needed."
    }
  ]
}
