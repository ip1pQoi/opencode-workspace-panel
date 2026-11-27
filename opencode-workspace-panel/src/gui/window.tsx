import { createEffect, createSignal } from "solid-js"

import {
  Command,
  ComposerPill,
  MenuItem,
  Panel,
  usePlugin,
  type PanelTab,
  type Plugin,
} from "@opencode/plugin/gui"

import { Workspace } from "../rpc"
import { PickFolder } from "./contract"
import type { definition } from "./definition"

function failure(error: unknown): string {
  if (error && typeof error === "object") {
    const candidate = error as { data?: { message?: string }; message?: string }
    if (typeof candidate.data?.message === "string") return candidate.data.message
    if (typeof candidate.message === "string") return candidate.message
  }
  return String(error)
}

function WorkspaceView(props: {
  session(): { id: string; directory: string }
  onChange(path: string): void
  onBrowse(): void
}) {
  const ctx = usePlugin<typeof definition>()
  const ui = ctx.ui
  const [draft, setDraft] = createSignal(props.session().directory)

  createEffect(() => setDraft(props.session().directory))

  return (
    <div style={{ display: "grid", gap: "12px", padding: "12px" }}>
      <div>
        <div style={{ opacity: 0.65, "font-size": "12px" }}>{ctx.t("panel.current")}</div>
        <code style={{ "word-break": "break-all" }}>{props.session().directory}</code>
      </div>

      <ui.TextInput
        label={ctx.t("panel.path")}
        value={draft()}
        placeholder={ctx.t("prompt.placeholder")}
        onInput={setDraft}
        onSubmit={(value) => props.onChange(value)}
      />

      <div style={{ display: "flex", gap: "8px" }}>
        <ui.Button variant="contrast" onClick={() => props.onChange(draft())}>
          {ctx.t("panel.change")}
        </ui.Button>
        <ui.Button icon="folder" onClick={() => props.onBrowse()}>
          {ctx.t("panel.browse")}
        </ui.Button>
      </div>
    </div>
  )
}

export const setup: Plugin.Setup<typeof definition> = (ctx) => {
  const workspace = () => ctx.client.rpc(Workspace)
  const panelKey = () => `${ctx.id}:workspace`

  const openPanel = () => {
    const session = ctx.sessions.current()
    if (session) ctx.layout.open(panelKey(), session)
  }

  const change = async (sessionID: string, path?: string) => {
    const raw = path ?? (await ctx.dialogs.prompt({
      title: ctx.t("prompt.title"),
      description: ctx.t("prompt.description"),
      placeholder: ctx.t("prompt.placeholder"),
    }))

    if (!raw || !raw.trim()) return

    try {
      const result = (await workspace().change({ sessionID, path: raw.trim() })) as { directory: string }
      ctx.toast.show({
        variant: "success",
        title: ctx.t("toast.changed"),
        description: result.directory,
      })
    } catch (error) {
      ctx.toast.show({
        variant: "error",
        title: ctx.t("toast.failed"),
        description: failure(error),
      })
    }
  }

  const browse = async (sessionID: string) => {
    if (ctx.app.platform === "desktop") {
      const picked = await ctx.main(PickFolder).pick()
      if (picked) await change(sessionID, picked)
      return
    }

    await change(sessionID)
  }

  ctx.add(Command, () => ({
    id: "open",
    title: ctx.t("command.open"),
    run: openPanel,
  }))

  ctx.add(Command, () => ({
    id: "change",
    title: ctx.t("command.change"),
    enabled: !!ctx.sessions.current(),
    run: () => {
      const session = ctx.sessions.current()
      if (session) return change(session.id)
    },
  }))

  ctx.add(MenuItem, (): MenuItem => {
    const session = ctx.sessions.current()

    return {
      menu: "session.panel",
      id: "workspace",
      title: ctx.t("menu.open"),
      icon: "folder",
      opened: !!session && ctx.layout.state(panelKey(), session) !== "closed",
      run: openPanel,
    }
  })

  const tab: PanelTab = {
    id: "workspace",
    get title() {
      return ctx.t("panel.title")
    },
    closable: "compact",
    fallback: true,
  }

  ctx.add(Panel, {
    id: "workspace",
    region: "side",
    width: "narrow",
    list: (input) => (input.open.includes("workspace") ? [tab] : []),
    render: (props) => (
      <WorkspaceView
        session={() => props.session}
        onChange={(path) => change(props.session.id, path)}
        onBrowse={() => browse(props.session.id)}
      />
    ),
  })

  ctx.add(ComposerPill, {
    id: "project-root",
    show: (input) => ({
      label: input.session.directory,
      icon: "folder",
      title: ctx.t("panel.title"),
      rows: [
        { id: "type", label: ctx.t("pill.change"), run: () => change(input.session.id) },
        { id: "browse", label: ctx.t("pill.browse"), run: () => browse(input.session.id) },
      ],
    }),
  })
}
