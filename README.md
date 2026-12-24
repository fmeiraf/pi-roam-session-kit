# Session Kit

**Switch projects without losing your place. Keep different conversations close to the same work.**

Session Kit extends the Coding app in Pi Roam. Keep the sessions you’re using in tabs, open a fresh chat for a second line of work, and leave the reference document where you can see it.

[Install](#install) · [Take the tour](#take-the-tour) · [Settings](#settings) · [Changelog](CHANGELOG.md)

[![Pi Roam Coding with project-colored tabs, Planning and Review chats, and the Atlas launch brief docked on the right](docs/media/overview.png)](docs/media/overview.png)

*One launch session: Planning and Review have their own chat tabs. The brief stays open on the right.*

## Install

In Pi Roam, go to **Plugins → Add plugin** and paste `git:github.com/fmeiraf/pi-roam-session-kit@v0.7.1-install`. Or run:

```sh
pi-roam plugin install git:github.com/fmeiraf/pi-roam-session-kit@v0.7.1-install
```

Tested on **Pi Roam 1.10.0**. Use the `-install` tag for Git installs. If you already use a local checkout, update that source instead of adding a second copy. [Development and packaging](docs/development.md)

## Take the tour

### 1. Pick up where you left off

Open **Launch review**, hop over to **Interview synthesis**, then come back to the exact view you left. The open tabs are remembered in this browser. The **×** closes a tab without removing the session.

A project’s filled sidebar badge matches its tab dots. Sessions in the sidebar stay visually quiet: just the active row gets a tint. Each project’s color is saved on your Pi.

[![Switching between Atlas and Fieldwork sessions, then returning to Planning with the launch brief still open](docs/media/session-tabs.gif)](docs/media/session-tabs.gif)

<details>
<summary>Sidebar shortcuts, project names, and automatic session titles</summary>

[![Current sidebar in dark and light modes with filled project badges and a tinted active session](docs/media/sidebar-styling.png)](docs/media/sidebar-styling.png)

When you create a **New project**, choosing a folder suggests its name. A name you type yourself won’t be replaced. On desktop, hover a session row or Tab to **Archive** and **Delete**. Archive is reversible; Delete asks before permanently removing the session and its contents. On a narrow screen, use the row’s **⋯** menu. [See the row controls](docs/media/sidebar-actions.png)

**Session Namer** is opt-in. The Pi owner picks a connected model, which can be different from the one in Chat. After the first successful reply in a new session’s main chat, it can shorten the opening-message title. Manually chosen titles stay as they are.

[![The opening keyboard QA prompt becomes the short session title Onboarding keyboard QA](docs/media/session-namer.gif)](docs/media/session-namer.gif)

</details>

### 2. Keep planning and review separate, not scattered

Open **Chats** at the right of the tab bar (or from the session’s **+** menu) and create a fresh conversation. Planning and Review can each use their own model and have separate histories. Both can refer to the same session documents and files.

Type `@Review` to find the other chat under **Chats in this session**. After sending the message, click the chip to open Review. It passes the chat’s identity, not its transcript, and doesn’t send a message to Review.

[![The top-bar Chats shortcut opens the chat list; selecting and sending @Review creates a chip that opens Review](docs/media/multi-chat.gif)](docs/media/multi-chat.gif)

<details>
<summary>Where Chats and Subagents show up</summary>

Use **Chats** in the top bar to create or reopen a conversation. Closing a chat tab leaves its history intact. People with access to the session can read its chats; session editors can create them. [See the @ picker at full size](docs/media/chat-mentions.png)

On Pi Roam 1.10, those conversations can also appear in the native **Subagents** panel above the composer. Opening a chat from Session Kit does not start a delegated task.

[![Pi Roam’s native Subagents panel above the main chat composer, with Planning and Review listed](docs/media/subagents.png)](docs/media/subagents.png)

</details>

### 3. Keep the chat in view, or give the brief the whole pane

Documents and Settings open as tabs beside Chat. **Pin to the right** puts a view next to the conversation; **Move beside Chat** brings it back. In a desktop split, the arrows beside the active tab expand that pane, then restore the split at its previous size.

[![The launch brief starts beside Chat, docks to the right, expands, and restores the split](docs/media/pane-focus.gif)](docs/media/pane-focus.gif)

<details>
<summary>Open a Thought without losing the conversation</summary>

Thoughts, tool calls, compaction summaries, and handoff notes open on the right automatically. Existing manual splits are left alone. Pi Roam’s native zoom shortcut still works.

[![Clicking a Thought opens Steps on the right while Chat remains visible on the left](docs/media/transcript-details.gif)](docs/media/transcript-details.gif)

[Open the full-size Steps screenshot](docs/media/transcript-details.png)

</details>

*All captures use the current Session Kit 0.7.1 UI in a disposable Pi Roam workspace with local mock models. Click a preview to enlarge it.*

## Settings

Open **Your settings → Session Kit**. Pane Focus, Tabs beside Chat, Session Tabs, Project markers, and Sidebar styling are on by default. Turn off Sidebar styling to return to Pi Roam’s native look without disabling project colors or the row actions. Global sessions have neutral tab dots. [See the settings panel](docs/media/settings.png)

**Naming and privacy.** Session Namer is off by default and only the Pi owner can configure it. If enabled, it sends a short excerpt of the opening typed request and final reply to the selected provider. It doesn’t send attachments, tool calls or results, or the rest of the transcript. The model must be available to the session. If naming is off or fails, the original title remains; existing sessions aren’t renamed in bulk.
