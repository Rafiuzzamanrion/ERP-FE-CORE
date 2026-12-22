import { setupServer } from "msw/node";

/** Each test adds the handlers it needs. An unexpected request fails the test. */
export const server = setupServer();
