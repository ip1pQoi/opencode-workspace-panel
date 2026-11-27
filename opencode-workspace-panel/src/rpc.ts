import { Rpc } from "@opencode/plugin/rpc"

const errorMessage = {
  type: "object",
  properties: { message: { type: "string" } },
  required: ["message"],
  additionalProperties: false,
} as const

export const Workspace = Rpc.define({
  id: "opencode-workspace-panel",
  methods: {
    current: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        required: ["sessionID"],
        additionalProperties: false,
      } as const,
      output: {
        type: "object",
        properties: { directory: { type: "string" } },
        required: ["directory"],
        additionalProperties: false,
      } as const,
      errors: { failed: errorMessage },
    },
    change: {
      input: {
        type: "object",
        properties: {
          sessionID: { type: "string" },
          path: { type: "string" },
        },
        required: ["sessionID", "path"],
        additionalProperties: false,
      } as const,
      output: {
        type: "object",
        properties: { directory: { type: "string" } },
        required: ["directory"],
        additionalProperties: false,
      } as const,
      errors: { failed: errorMessage },
    },
  },
  events: {},
})
