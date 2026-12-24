# Session Kit

Optional improvements for Pi Roam Coding: project-colored session tabs, multiple chats with shared documents, view placement, and short titles for new sessions.

## Your settings → Session Kit

- **Pane Focus** (on by default, per person). In a desktop split, click the diagonal arrows next to the active tab’s name. Click the inward arrows to restore the split, including its pane sizes. Pi Roam’s built-in zoom command still works (`⌘ ;` then `Z` on Mac, or `Ctrl ;` then `Z` elsewhere).
- **Tabs beside Chat** (on by default). New Coding views, including documents and Session Settings, open in the same tab bar as Chat. Use **Pin to the right** beside an active view’s name to show it next to Chat, and **Move beside Chat** to bring it back. Thoughts, tool calls, compaction summaries, and handoff notes open on the right automatically. Existing manual splits are left alone.
- **Session Tabs** (on by default). Opening a session in Coding adds it to the **Open sessions** bar. Switch there to return to the last view you had selected. The × removes a tab, not the session or its work. Open tabs are remembered in this browser. Switching uses Pi Roam’s normal session navigation; it doesn’t keep inactive session views mounted.
- **Project markers** (on by default). The same color identifies a Pi Roam project in the sidebar and session tab bar. Hover a marker for the project’s name. Sessions in Global show a neutral dot. Colors follow the project a session belongs to, not the chat’s current working directory.
- **Session Namer** (off by default, Pi owner only). Pick a fast, low-cost model from a connected provider, then turn it on. If your chosen provider lists Terra, you can pick it; no model is hard-coded. Keep thinking off or minimal for speed and cost. The naming model can be different from the model in the composer.

After the first successful reply in a session’s main conversation, Session Namer can replace Pi Roam’s first-message title. It sends a short excerpt of the first typed request and final reply to the selected provider. It does not include attachments, tool calls or results, or the rest of the transcript. The selected provider must be available to that session. It does not run a batch over existing sessions, switch providers on failure, or replace a title that differs from the original first-message title. If naming fails or is switched off, Pi Roam’s original name remains.

## Several chats in one session

Click **Chats** at the right of the session tab bar, or choose **Chats** from the session’s **+** menu. Give the chat a name if you like and click **New chat**. It opens a fresh conversation, not a fork or a separate session. Chat histories and model choices are independent. Use the normal model picker in each chat, and use **Pin to the right** or native tab dragging to display chats side by side.

Documents and files remain shared at the session level. Keep a document tab open while switching chats, or reference it with **@** in whichever conversation needs it. Other chats do not automatically receive its transcript. Closing a chat tab doesn’t erase the chat; reopen it from **Chats**. The list is part of the session, so anyone with access can read the chats and session editors can create them.

Type **@** and part of a chat’s name to find it under **Chats in this session**. A sent chip opens that chat. The mention tells the model which chat you mean; it doesn’t send a message there or attach its transcript.

## Installation

In **Plugins → Add plugin**, enter `git:github.com/fmeiraf/pi-roam-session-kit@v0.4.1-install`. From the command line:

```sh
pi-roam plugin install git:github.com/fmeiraf/pi-roam-session-kit@v0.4.1-install
```

Use the `-install` tag for Git installs. It keeps the same code and peer compatibility as `main`, without the dev dependencies that Git installs would try to resolve against npm.

For local development, add the checkout’s absolute path as the source instead. Install **one** source at a time: Session Kit keeps the original plugin ID (`fmeira.panefocus`) so an upgrade retains its saved settings. Disable **Session Kit** on the Plugins page to turn off all of its features.

### Compatibility and development

Tested on Pi Roam 1.10.0. The pane controls use native tab markup and layout operations. Tab placement shares Coding’s version-1 area slot; session history uses its own stored slot. For a model not already loaded in the session, `model-bridge.ts` is a version-pinned compatibility adapter: Pi Roam 1.10 doesn’t expose a public way to load a separate chat model with its revision-bound authorization. The adapter never reads keys from disk or bypasses the session’s provider permissions. Recheck this integration before widening the peer version.

Use the matching Pi Roam SDK for development. If that exact SDK version is not available from npm, follow Pi Roam’s local-release instructions to obtain the matching tarballs. Run `npm run check`, `npm test`, and `npm pack --dry-run`. The package ships source and exports `./contract` only.

Before publishing to npm, confirm ownership of the `@fmeiraf` npm scope, choose a license, and make the SDK available to users. Then remove the `private` guard, keep `package.json` and `plugin.json` versions in sync, and add a versioned `CHANGELOG.md` entry. This repository is public source; no open-source license has been selected yet.

 To smoke test naming, select a second provider for Session Namer, start a new session on your main model, and check that the sidebar changes after the first reply. Then repeat with Session Namer disabled to verify the built-in title is kept.
