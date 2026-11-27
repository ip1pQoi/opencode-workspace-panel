import { dialog } from "electron"
import type { Plugin } from "@opencode/plugin/gui"

import { PickFolder } from "./contract"

export const main: Plugin.MainSetup = (ctx) => {
  ctx.provide(PickFolder, {
    pick: async (_input, caller) => {
      const parent = ctx.windows.get(caller.window) ?? ctx.windows.focused()

      const result = await dialog.showOpenDialog(parent!, {
        title: "Choose project folder",
        properties: ["openDirectory"],
      })

      if (result.canceled || result.filePaths.length === 0) return ""
      return result.filePaths[0] ?? ""
    },
  })
}
