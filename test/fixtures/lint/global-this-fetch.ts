// Lint fixture: reaches fetch through the global object.
export const get = (): Promise<unknown> => globalThis.fetch("x");
