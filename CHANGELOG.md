# Changelog

## [0.11.0]

- Open new Coding views in the right pane by default. The dock button switches between the split and a full-width view.
- Open HTML widgets and HTML files full width in the main tab bar. Sessions still open as standalone session tabs.

## [0.10.1]

- Ask Session Namer for short, plain-language titles about the main task. Keep Pi Roam’s original title if the model returns a long or slug-like name.

## [0.10.0]

- Remove Session Kit’s expand and restore buttons. Keep right docking and Pi Roam’s native zoom command.
- Start Session Namer in the background on the first typed message. Send only that message’s excerpt, not the assistant’s reply.

## [0.9.2]

- Remove the inline New Session **+** from project rows. The sidebar New menu and creation shortcuts remain available.

## [0.9.1]

- Move Search from the top of the Coding sidebar to a footer icon beside Settings, including the collapsed rail and compact drawer. Keep the native Search menu and shortcut.

## [0.9.0]

- Split the Coding sidebar’s New control into a contextual New session action and a grouped creation menu. Add a direct session composer shortcut on project rows.
- Add conflict-free defaults behind Pi Roam’s `mod+;` prefix: `N` for a session in the current project and `P` for a project. Show the effective bindings in tooltips and the menu.

## [0.8.1]

- Keep Pi Roam’s native Archive and Restore actions visible inline in the Subagents panel without hiding the row timestamps.

## [0.8.0]

- Give session tabs rounded edges and a project-colored wash on the active tab. Add a matching accent to active pane tabs, and keep Chats visible when the session strip scrolls.

## [0.7.1]

- Reserve a distinct, persistent color per project so sidebar badges and session tabs no longer share a color across projects.
- Use smaller sidebar type and tighter row spacing while retaining compact-drawer touch targets.

## [0.7.0]

- Suggest the selected folder’s name in the native New Project form without overwriting a name you type.

## [0.6.2]

- Make the sidebar project icon a filled badge in the exact color of its tab dots. Keep the badge color visible when the disclosure chevron replaces the icon.

## [0.6.1]

- Show project color once in the sidebar heading, on its layer icon, instead of repeating dots next to every session. Keep the active row’s tint and open-tab markers.

## [0.6.0]

- Give the Coding sidebar bolder project headings, layer icons, indented session rows, and a subtle project tint on the active session. Sidebar styling can be turned off independently of project markers.

## [0.5.1]

- Keep sidebar project markers visible after live session title changes, including a new session’s automatic title. Show the same marker on the project row and its session rows and tabs.

## [0.5.0]

- Add inline Archive and Delete icons to the desktop Coding sidebar, including pinned sessions. Delete requires confirmation. Both actions remove the session from the open-session tabs.

## [0.4.1]

- Add searchable chat mentions to the composer’s `@` picker. Sent mentions open the named chat and include its identity without copying its transcript.

## [0.4.0]

- Add matching project markers to session tabs and the Coding sidebar.
- Add fresh, named conversations within a session, with their own history and model and shared session documents.

## [0.3.0]

- Place new views beside Chat by default, with controls to pin them on the right and move them back.
- Keep transcript details (thoughts, tool calls, summaries, and handoff notes) opening on the right.
- Add a session tab bar that remembers open sessions and their last selected views.

## [0.2.0]

- Rename Pane Focus to Session Kit without changing its plugin ID.
- Move the expand and restore control next to the active tab title.
- Add independent Pane Focus and Session Namer controls in Your settings.
- Add opt-in titles for new sessions using a connected model chosen by the Pi owner.

## [0.1.0]

- Add an expand and restore control to desktop Coding split panes.
