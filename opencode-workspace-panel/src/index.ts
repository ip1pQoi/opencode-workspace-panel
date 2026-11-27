import { stat } from "node:fs/promises"
import { homedir } from "node:os"
import { isAbsolute, resolve } from "node:path"

import { Plugin } from "@opencode/plugin"
import { Workspace } from "./rpc"

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function commandArgument(text: string, name: string): string {
  const value = String(text ?? "").trim()
  const prefix = `/${name}`

  return value.startsWith(prefix) ? value.slice(prefix.length).trim() : value
}

function expandHome(input: string): string {
  if (input === "~") return homedir()
  if (input.startsWith("~/") || input.startsWith("~\\")) return homedir() + input.slice(1)
  return input
}

async function resolveDirectory(input: string, current: string): Promise<string> {
  const trimmed = input.trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1")
  if (!trimmed) throw new Error("Project root path must not be empty.")

  const directory = resolve(current, expandHome(trimmed))
  const info = await stat(directory)
  if (!info.isDirectory()) throw new Error(`Not a directory: ${directory}`)

  return directory
}

export default Plugin.define({
  id: "opencode-workspace-panel",
  async setup(ctx) {
    const rpc = await ctx.rpc.register(Workspace, {
      current: async (input) => {
        const { sessionID } = input as { sessionID: string }
        const session = await ctx.session.get({ sessionID })
        return { directory: session.location.directory }
      },
      change: async (input, context) => {
        const { sessionID, path } = input as { sessionID: string; path: string }

        try {
          const session = await ctx.session.get({ sessionID })
          const directory = await resolveDirectory(path, session.location.directory)
          await ctx.session.move({ sessionID, directory })

          return { directory }
        } catch (error) {
          return context.error("failed", "Could not change project root", { message: message(error) })
        }
      },
    })

    const commands = await ctx.command.transform((editor) => {
      const execute = async ({
        sessionID,
        prompt,
        delivery,
      }: {
        sessionID: string
        prompt: { text?: string }
        delivery: "steer" | "queue"
      }) => {
        const raw = commandArgument(prompt.text ?? "", "project-root") || commandArgument(prompt.text ?? "", "cd")

        try {
          const session = await ctx.session.get({ sessionID })

          if (!raw) {
            await ctx.session.synthetic({
              sessionID,
              text: `Current project root: ${session.location.directory}`,
            })
            return
          }

          const directory = await resolveDirectory(raw, session.location.directory)
          await ctx.session.move({ sessionID, directory, delivery })
          await ctx.session.synthetic({ sessionID, text: `Project root changed to ${directory}.` })
        } catch (error) {
          await ctx.session.synthetic({
            sessionID,
            text: `Could not change project root: ${message(error)}`,
          })
        }
      }

      editor.add({
        name: "project-root",
        description: "Show or change the working directory of this session",
        execute,
      })
      editor.add({
        name: "cd",
        description: "Alias for /project-root",
        execute,
      })
    })

    return () => {
      void rpc.dispose()
      void commands.dispose()
    }
  },
})
