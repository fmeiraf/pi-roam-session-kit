# Session Kit

Optional improvements for Pi Roam Coding: project-colored session tabs, multiple chats with shared documents, view placement, and short titles for new sessions.

[Install Session Kit](#installation) · [See it in action](#see-it-in-action) · [Read the settings guide](#your-settings--session-kit)

[![Pi Roam Coding with project-colored session tabs, the Planning chat selected, and the shared Atlas launch brief open on the right](docs/media/overview.png)](docs/media/overview.png)

## See it in action

Captured in Pi Roam 1.10.0 using a demo workspace and local mock models. Click a preview to open it at full size.

### Dock, expand, and restore a pane

Open a document beside Chat, pin it to the right, then use the arrows next to its tab title to expand it and restore the original split.

[![A document moves from the Chat tab bar to the right pane, expands, then returns to the split](docs/media/pane-focus.gif)](docs/media/pane-focus.gif)

### Inspect transcript steps without leaving Chat

Thoughts, tool calls, compaction summaries, and handoff notes open on the right. Here, opening a Thought leaves the conversation visible on the left.

[![Clicking Thought opens the Steps tab in the right pane while Chat stays visible](docs/media/transcript-details.gif)](docs/media/transcript-details.gif)

[Still image](docs/media/transcript-details.png)

### Switch sessions by project color

Switch between Atlas and Fieldwork using the colored tabs, then return to the Planning chat and its open brief in Launch review.

[![Switching between blue Atlas tabs and an amber Fieldwork tab, then returning to the last view in Launch review](docs/media/session-tabs.gif)](docs/media/session-tabs.gif)

### Scan the sidebar by project

Bold project names and filled layer badges distinguish projects from their indented sessions. Each badge uses the exact color of its project’s tab dots. Project color appears once per heading instead of as a dot on every session row. The active row keeps a subtle tint, and the open-session tabs keep their dots. The style follows Pi Roam’s light and dark themes.

[![The redesigned Coding sidebar in dark and light themes, showing distinct Atlas and Examples API headings above indented sessions](docs/media/sidebar-styling.png)](docs/media/sidebar-styling.png)

### Name a project from its folder

In **New project**, choose a folder and the form uses its name by default. The title is still editable. If you type your own name, changing folders won’t overwrite it.

### Archive or delete from the sidebar

Hover a session in the desktop Coding sidebar or Tab to its controls. **Archive** moves it to the **Archive** section, where it can be restored. **Delete** asks first and permanently removes the session and its contents. Both actions use Pi Roam’s existing permissions. On narrow screens, use the row’s **⋯** menu.

[![Inline Archive and Delete icons beside Release QA in the Coding sidebar](docs/media/sidebar-actions.png)](docs/media/sidebar-actions.png)

### Keep separate chats around a shared brief

Planning and Review have separate histories and can use different models. Both can work alongside the same session document. Find `@Review` under **Chats in this session**, send the reference, and click the chip to open Review.

[![The Chats panel, the @Review picker, and the sent chip opening Review with the launch brief still on the right](docs/media/multi-chat.gif)](docs/media/multi-chat.gif)

[Still image](docs/media/chat-mentions.png)

### Give a new session a shorter title

With Session Namer enabled, Studio Chat answers the first message and the separately selected Quick Title model renames the session to **Onboarding keyboard QA**.

[![After the first reply, a long opening prompt becomes the short session title Onboarding keyboard QA](docs/media/session-namer.gif)](docs/media/session-namer.gif)

[Settings screenshot](docs/media/settings.png)

## Your settings → Session Kit

- **Pane Focus** (on by default, per person). In a desktop split, click the diagonal arrows next to the active tab’s name. Click the inward arrows to restore the split, including its pane sizes. Pi Roam’s built-in zoom command still works (`⌘ ;` then `Z` on Mac, or `Ctrl ;` then `Z` elsewhere).
- **Tabs beside Chat** (on by default). New Coding views, including documents and Session Settings, open in the same tab bar as Chat. Use **Pin to the right** beside an active view’s name to show it next to Chat, and **Move beside Chat** to bring it back. Thoughts, tool calls, compaction summaries, and handoff notes open on the right automatically. Existing manual splits are left alone.
- **Session Tabs** (on by default). Opening a session in Coding adds it to the **Open sessions** bar. Switch there to return to the last view you had selected. The × removes a tab, not the session or its work. Open tabs are remembered in this browser. Switching uses Pi Roam’s normal session navigation; it doesn’t keep inactive session views mounted.
- **Project markers** (on by default). Each project gets its own color, saved on your Pi and shared by its heading and open-session tabs. An existing project’s color may change once when upgrading from the older shared palette. The sidebar uses a colored layer icon (a dot if Sidebar styling is off) and doesn’t repeat it on each session row. Hover a tab dot for the project’s name. Sessions in Global have neutral tab dots. Colors follow the project a session belongs to, not the chat’s current working directory.
- **Sidebar styling** (on by default, per person). Use heavier project headings, layer icons, and quieter session rows. Turn it off to keep Pi Roam’s native sidebar styling without changing markers or row actions.
- **Session Namer** (off by default, Pi owner only). Pick a fast, low-cost model from a connected provider, then turn it on. If your chosen provider lists Terra, you can pick it; no model is hard-coded. Keep thinking off or minimal for speed and cost. The naming model can be different from the model in the composer.

After the first successful reply in a session’s main conversation, Session Namer can replace Pi Roam’s first-message title. It sends a short excerpt of the first typed request and final reply to the selected provider. It does not include attachments, tool calls or results, or the rest of the transcript. The selected provider must be available to that session. It does not run a batch over existing sessions, switch providers on failure, or replace a title that differs from the original first-message title. If naming fails or is switched off, Pi Roam’s original name remains.

## Several chats in one session

Click **Chats** at the right of the session tab bar, or choose **Chats** from the session’s **+** menu. Give the chat a name if you like and click **New chat**. It opens a fresh conversation, not a fork or a separate session. Chat histories and model choices are independent. Use the normal model picker in each chat, and use **Pin to the right** or native tab dragging to display chats side by side.

Documents and files remain shared at the session level. Keep a document tab open while switching chats, or reference it with **@** in whichever conversation needs it. Other chats do not automatically receive its transcript. Closing a chat tab doesn’t erase the chat; reopen it from **Chats**. The list is part of the session, so anyone with access can read the chats and session editors can create them.

Type **@** and part of a chat’s name to find it under **Chats in this session**. A sent chip opens that chat. The mention tells the model which chat you mean; it doesn’t send a message there or attach its transcript.

## Installation

In **Plugins → Add plugin**, enter `git:github.com/fmeiraf/pi-roam-session-kit@v0.7.1-install`. From the command line:

```sh
pi-roam plugin install git:github.com/fmeiraf/pi-roam-session-kit@v0.7.1-install
```

Use the `-install` tag for Git installs. It keeps the same code and peer compatibility as `main`, without the dev dependencies that Git installs would try to resolve against npm.

For local development, add the checkout’s absolute path as the source instead. Install **one** source at a time: Session Kit keeps the original plugin ID (`fmeira.panefocus`) so an upgrade retains its saved settings. Disable **Session Kit** on the Plugins page to turn off all of its features.

### Compatibility and development

Tested on Pi Roam 1.10.0. The pane controls use native tab markup and layout operations. Tab placement shares Coding’s version-1 area slot; session history uses its own stored slot. For a model not already loaded in the session, `model-bridge.ts` is a version-pinned compatibility adapter: Pi Roam 1.10 doesn’t expose a public way to load a separate chat model with its revision-bound authorization. The adapter never reads keys from disk or bypasses the session’s provider permissions. Recheck this integration before widening the peer version.

Use the matching Pi Roam SDK for development. If that exact SDK version is not available from npm, follow Pi Roam’s local-release instructions to obtain the matching tarballs. Run `npm run check`, `npm test`, and `npm pack --dry-run`. The package ships source and exports `./contract` only.

Before publishing to npm, confirm ownership of the `@fmeiraf` npm scope, choose a license, and make the SDK available to users. Then remove the `private` guard, keep `package.json` and `plugin.json` versions in sync, and add a versioned `CHANGELOG.md` entry. This repository is public source; no open-source license has been selected yet.

To smoke test naming, select a second provider for Session Namer, start a new session on your main model, and check that the sidebar changes after the first reply. Then repeat with Session Namer disabled to verify the built-in title is kept.
