# SoftwareDeployed Pi

A reproducible Linux profile for [Pi](https://pi.dev) with an optional Neovim + tmux workspace, Paseo integration, and a configurable Jev stop guard. This repo pins and connects the components; development stays in their own repositories.

## Quick start

Use a permanent checkout. Install Git, Bash, npm and Node.js **24.22.3+ on the 24.x line or 26.13.1+**. The split workspace also needs tmux (3.4 recommended) and Neovim 0.11+ on PATH. Review the pinned packages and component revisions first: Pi extensions run code as your user.

```bash
git clone https://github.com/SoftwareDeployed/pi.git "$HOME/projects/pi"
cd "$HOME/projects/pi"
npm ci
npm run setup
npm test
bin/pi --version
PI_PLAIN=1 bin/pi
```

Use `/login` to connect a model provider and `/model` to choose a model your account supports. The template selects `openai-codex/gpt-6.3-astra`. Quit Pi and run `bin/pi` to launch the editor workspace. For terminal-only use, keep `PI_PLAIN=1`. Commands such as `bin/pi list`, piped input and invocations from inside tmux go to the pinned CLI without nesting tmux.

**No credentials are included.** Set `TYPESAFE_API_KEY` through your local secret manager for `typesafe/jev-latest`. Without it, use `/config:auto-goal model default` to use your session model, or `/config:auto-goal disable`. Set `Z_AI_API_KEY` for Z.ai tools. Optional MCP: adapt [the example](config/mcp.example.json) to your own endpoints and save it as `mcp.json` in the profile directory. Remove unused servers. Never commit tokens, endpoint secrets, session logs or model credentials.

## What gets installed

| Component | Role |
| --- | --- |
| [pi-nvim](https://github.com/SoftwareDeployed/pi-nvim) | Workspace launcher, tmux bindings, Neovim config and LSP setup |
| [pi-auto-goal-jev](https://github.com/SoftwareDeployed/pi-auto-goal-jev) | Jev classifier and automatic continuation with [configurable pause rules](docs/pause-rules.md) |
| [pi-ide.nvim](https://github.com/ldelossa/pi-ide.nvim) + [Pi IDE](https://github.com/SoftwareDeployed/pi-ide) | Live buffers, proposed edits, code walkthroughs and language tools. Both the main agent and workers use the fork pinned by pi-nvim. After acceptance, a fresh request can propose another edit without a new user message. Stale writes remain blocked. |
| [vim-tmux-navigator](https://github.com/christoomey/vim-tmux-navigator) and [vim-reason-plus](https://github.com/reasonml-editor/vim-reason-plus) | Pane movement and Reason support |
| [Pinned npm packages](package.json) | Pi CLI, interactive subagents, background tasks, compact/session/memory tools, usage meters, Codex fast mode, Z.ai tools and browser integration |

[pi-helix-integration](https://github.com/SoftwareDeployed/pi-helix-integration) is an alternative editor setup, not a dependency. This profile uses upstream `pi-smart-memory`, not any host-specific worktree mapping. Memory backends, extra skills, external browser services and language toolchains are configured separately.

## Shell and Paseo

For Bash, add this line to `~/.bashrc` (after any old `pi` function), then open a new shell:

```bash
pi() { "$HOME/projects/pi/bin/pi" "$@"; }
```

For **Paseo → Host settings → Terminal profiles**, edit Pi on the host. Set the command to the **absolute** path of `bin/pi` in this checkout and add two separate arguments: `--workspace` and `{{{prompt}}}`. Use a new terminal. No shell function is needed for Paseo. The optional prompt is used when creating the session, not when reattaching.

The normal server is `sd-pi`. Paseo uses a separate server per terminal. Set `PI_NVIM_SESSION` to a unique name for a second project. Detaching preserves the session and its original working directory. Run the same command to reattach. The launcher does not overwrite npm's Pi executable or modify your global tmux config.

### Try the workflow

1. Press `Alt+h` to focus Neovim. Run `:e README.md` or `:e .` to browse. `Space p` shows the IDE connection; `/ide` in Pi connects manually.
2. Select code with `V` and `j`, then `Space a`. Use `e` explain, `f` fix, `r` refactor, `t` tests, `d` docs, `w` walkthrough, `o` optimize or `c` custom. Start with empty Pi input: the menu pastes the selection and focuses Pi **without submitting**. Press Enter to send.
3. Navigate a tour with `:PiWalkNext`, `:PiWalkPrev` and `:PiWalkEnd`. Review a proposed diff in Neovim: `:w` in the proposal accepts it; closing the diff discards it.
4. `Alt+w` cycles panes, `Alt+h/l` moves left/right, `Alt+a` swaps the main pane with a subagent, and `Ctrl+Space d` detaches. Workers appear side by side beneath Pi, leaving Neovim full-height. Use `gt` to switch to an incoming review without losing the active draft. `/config:auto-goal status` shows the judge settings.

Optional TypeScript/Vue servers use the workspace's private prefix:

```bash
npm install --prefix .runtime/lsp typescript@5.9.3 typescript-language-server@5.3.0 @vue/language-server@3.4.3 @vue/typescript-plugin@3.4.3
```

For PHP or OCaml, put `intelephense` or `ocamllsp` on PATH. Check `:checkhealth vim.lsp` in a project.

## Files, updates and removal

- `npm ci` installs the CLI and npm extensions locally using [package-lock.json](package-lock.json). `npm run setup` fetches [five pinned Git revisions](components.json) into `.runtime/` and installs component dependencies. The visual menu, launcher changes and generic pause guard are included in the pinned component repositories; no local patches are needed. No other checkout is modified.
- Settings are seeded **only when absent** in `~/.local/share/softwaredeployed-pi/agent`, separate from `~/.pi/agent`. To use another directory, export an absolute `PI_PROFILE_HOME` before setup and keep it set when launching. Use a fresh directory, not an existing Pi installation. Pi authentication and sessions live there. Existing environment variables and shared system skills can still affect Pi.
- Fresh profiles load `.runtime/pi-nvim/review-guard.ts` in the main agent and `.runtime/pi-nvim/subagent-review.ts` in workers. Existing profiles: keep your other extensions, add the absolute guard path to `settings.json` → `extensions`, and use `/config:subagent extensions` to add the worker path. Compare `config/auto-goal.json` with your installed pause rules. Finish open reviews before running `/reload`; start new workers to pick up the change.
- Runtime settings contain absolute paths. If moving the checkout, back up and regenerate `settings.json`. To update, stop the workspace, pull the hub, move `.runtime` aside, then repeat `npm ci`, `npm run setup` and `npm test`. Compare [config templates](config/) with your installed settings; existing files are not overwritten. Use `/reload` after manual configuration changes. Don't use `pi update` to manage these local pins.
- To uninstall, remove the Bash function and Paseo profile changes, stop the profile's tmux sessions and remove the checkout. Keep the profile directory if you want to retain session history and credentials.
