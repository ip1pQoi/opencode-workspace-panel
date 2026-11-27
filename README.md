# opencode-workspace-panel

Порт плагина `dsh-workspace-panel` для OpenCode V2 (Desktop GUI + сервер).

## Что делает

- `/project-root [path]` — показывает или меняет рабочую папку текущей сессии.
- `/cd [path]` — алиас для `/project-root`.
- Панель **Project root** в боковой области сессии: текущий путь, ввод нового пути, кнопка **Browse…** (системный диалог выбора папки).
- Пилюля над композером с быстрыми действиями **Type a path…** / **Choose folder…**.
- Команды в палитре: **Open project root panel**, **Change project root**.

Относительные пути разрешаются относительно текущей папки сессии; поддерживается `~`.

## Установка

Плагин лежит в глобальной папке плагинов:

```text
~/.config/opencode/plugins/opencode-workspace-panel
```

Серверная часть подхватывается автоматически из `~/.config/opencode/plugins`, но чтобы Desktop GUI подключил bundle, плагин нужно явно указать в глобальном `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./plugins/opencode-workspace-panel"],
}
```

После изменения конфигурации или сборки перезапустите сервис:

```bash
opencode service restart
```

GUI-часть загружается из `dist/gui-experimental.cjs`; после изменений исходников пересоберите:

```bash
npm install
npm run build
```


## Совместимость

Собрано и проверено против OpenCode `2.4.2` / `@opencode/plugin` `2.4.2`.
