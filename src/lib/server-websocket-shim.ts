// supabase-js builds a realtime client as soon as a client is created, and that needs a
// WebSocket constructor. Node 20 has none, so server rendering would throw and the page
// would show its error state. This app never uses realtime, so on the server a placeholder
// is enough. Node 22+ already has WebSocket and skips this.
if (typeof window === "undefined" && typeof globalThis.WebSocket === "undefined") {
  class UnusedWebSocket {
    constructor() {
      throw new Error("Realtime is not available on the server");
    }
  }
  Object.defineProperty(globalThis, "WebSocket", {
    value: UnusedWebSocket,
    configurable: true,
    writable: true,
  });
}

export {};
