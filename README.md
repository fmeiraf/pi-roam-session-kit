# Session Kit

**Sidebar styling, session tabs, and pane controls for Pi Roam Coding.**

Session Kit changes how Coding lays out projects, sessions, and views. It also adds separate chats inside a session and two ways to name new work: from a project folder or from a session’s first exchange.

[Install](#install) · [Features](#features) · [Settings](#settings) · [Changelog](CHANGELOG.md)

[![Pi Roam Coding with project-colored tabs, Planning and Review chats, and the Atlas launch brief docked on the right](docs/media/overview.png)](docs/media/overview.png)

## Install

In Pi Roam, go to **Plugins → Add plugin** and paste `git:github.com/fmeiraf/pi-roam-session-kit@v0.9.1-install`. Or run:

```sh
pi-roam plugin install git:github.com/fmeiraf/pi-roam-session-kit@v0.9.1-install
```

Tested on **Pi Roam 1.10.0**. Use the `-install` tag for Git installs. If you already use a local checkout, update that source instead of adding a second copy. [Development and packaging](docs/development.md)

## Features

[New menu and shortcuts](#new-menu-and-shortcuts) · [Sidebar styling](#sidebar-styling) · [Session tabs](#session-tabs) · [Multiple chats](#multiple-chats-and-mentions) · [Pane controls](#view-placement-and-pane-focus) · [Project naming](#project-naming) · [Session naming](#session-naming)

### Sidebar styling

Session Kit gives Coding’s sidebar compact typography, bold project headings, and filled layer badges instead of folder icons. Each project gets its own saved color. The sidebar uses that color on the badge and as a subtle tint on the active session, without repeating dots on every row.

[![Current sidebar in dark and light modes with filled project badges and a tinted active session](docs/media/sidebar-styling.png)](docs/media/sidebar-styling.png)

Desktop session rows also get inline **Archive** and **Delete** controls on hover and keyboard focus. Archive is reversible; Delete asks for confirmation. On narrow screens, these actions stay in the native row menu. [See the inline controls](docs/media/sidebar-actions.png)

**Search** sits in the sidebar footer next to Settings, keeping the project list clear. The magnifying glass opens Pi Roam’s existing Search menu, as does `⌘ K` (`Ctrl K` on Windows/Linux). [See the footer](docs/media/sidebar-search.png)

### New menu and shortcuts

The sidebar's **New session** button opens a composer in the project shown on the button. The chevron opens a grouped menu for sessions, projects, documents, and other item types. Every project row also has a **+** that goes straight to that project’s composer. No session is created until you send the first message.

| Action | macOS | Windows/Linux |
| --- | --- | --- |
| Start a session in the current project | `⌘ ;` then `N` | `Ctrl ;` then `N` |
| Open the New project form | `⌘ ;` then `P` | `Ctrl ;` then `P` |

Hover or focus the relevant controls to see shortcut hints. The menu shows the bindings in effect, including changes made in **Your settings → Keyboard shortcuts**. Browser shortcuts like `⌘ T` and `⌘ P` stay untouched.

[![The New split button and creation menu, with project scope and shortcut hints](docs/media/creation-menu.png)](docs/media/creation-menu.png) · [See the project-row +](docs/media/creation-sidebar.png)

### Session tabs

Session Kit adds an **Open sessions** bar to Coding. Tabs have softened corners and dots that match their project badges. The active tab uses a wash of that project color; sessions in Global stay neutral. The **Chats** shortcut stays visible as the tabs scroll. The bar remembers open tabs in this browser and restores the last view within a session. Closing a tab doesn’t archive or delete the session.

[![Switching between Atlas and Fieldwork sessions in the added session tab bar](docs/media/session-tabs.gif)](docs/media/session-tabs.gif)

### Multiple chats and mentions

The **Chats** shortcut in the session bar and **+** menu adds named conversations inside a single Coding session. Each chat has its own history and model choice, while files and documents remain shared at the session level. Closing a chat tab leaves its history intact.

Session Kit adds **Chats in this session** to the `@` picker. A sent chip opens the referenced chat and passes its identity, not its transcript. It doesn’t send a message to the referenced chat.

[![The top-bar Chats shortcut opens the chat list; selecting and sending @Review creates a chip that opens Review](docs/media/multi-chat.gif)](docs/media/multi-chat.gif)

<details>
<summary>Chats shortcut, access, and native Subagents panel</summary>

People with access to the session can read its chats; session editors can create them. [See the @ picker at full size](docs/media/chat-mentions.png)

On Pi Roam 1.10, these conversations can also appear in the native **Subagents** panel above the composer. Session Kit doesn’t start a delegated task when it creates or opens a chat. The panel keeps the native **Archive** and **Restore** buttons visible beside the rows when you have permission to use them. Archiving doesn’t erase the conversation; Pi Roam 1.10 doesn’t offer permanent deletion of an individual subagent.

[![Pi Roam’s native Subagents panel above the main chat composer, with inline Archive buttons beside Planning and Review](docs/media/subagents.png)](docs/media/subagents.png)

</details>

### View placement and Pane Focus

Session Kit opens documents and Settings as tabs beside Chat rather than in a new split. **Pin to the right** and **Move beside Chat** change a view’s placement. **Pane Focus** adds expand and restore arrows beside the active tab title in a desktop split and preserves the previous pane sizes when you restore it. Active view tabs have a small accent in the session’s project color.

[![The launch brief starts beside Chat, docks to the right, expands, and restores the split](docs/media/pane-focus.gif)](docs/media/pane-focus.gif)

<details>
<summary>Transcript detail placement</summary>

Thoughts, tool calls, compaction summaries, and handoff notes automatically open on the right. Existing manual splits and Pi Roam’s native zoom shortcut are unchanged.

[![Clicking a Thought opens Steps on the right while Chat remains visible on the left](docs/media/transcript-details.gif)](docs/media/transcript-details.gif)

[Open the full-size Steps screenshot](docs/media/transcript-details.png)

</details>

### Project naming

Session Kit fills the title in the native **New project** form with the selected folder’s name. For example, `~/work/Acme Tools` suggests **Acme Tools**. If you type a custom title, changing the folder won’t replace it. Existing project names aren’t touched.

### Session naming

**Session Namer** can replace Pi Roam’s opening-message title with a short title after the first successful reply in the main chat. It’s off by default. The Pi owner chooses a connected model, which can be different from the chat’s model. Manually chosen titles stay as they are.

[![The opening keyboard QA prompt becomes the short session title Onboarding keyboard QA](docs/media/session-namer.gif)](docs/media/session-namer.gif)

<details>
<summary>What the naming model receives</summary>

When enabled, Session Namer sends a short excerpt of the opening typed request and final reply to the selected provider. It doesn’t send attachments, tool calls or results, or the rest of the transcript. The selected model must be available to the session. If naming fails or is disabled, the original title stays. Existing sessions aren’t renamed in bulk.

</details>

*Captured in Pi Roam 1.10.0 with Session Kit 0.8–0.9, a disposable workspace, and local mock models. Click a preview to enlarge it.*

## Settings

Open **Your settings → Session Kit**. Pane Focus, Tabs beside Chat, Session Tabs, Project markers, and Sidebar styling are on by default. Turn off Sidebar styling to return to Pi Roam’s native look without disabling project colors or inline row actions. [See the settings panel](docs/media/settings.png)
