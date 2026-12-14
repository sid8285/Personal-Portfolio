import { defineFunction } from "@aws-amplify/backend";

export const guestbook = defineFunction({
  name: "guestbook",
  entry: "./handler.ts",
  timeoutSeconds: 10,
  memoryMB: 256,
});
