import { Schema } from "effect"
import { Ipc } from "@opencode/plugin/gui"

export const PickFolder = Ipc.define({
  id: "opencode-workspace-panel.pickFolder",
  methods: {
    pick: {
      output: Schema.String,
    },
  },
})
