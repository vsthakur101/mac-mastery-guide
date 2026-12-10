# Content Outline — The Syllabus

This is the actual "book": every module, and every guide within it, that the finished app should contain. Each bullet is one guide (one MDX file). This is deliberately exhaustive — treat it as a backlog to pull from, not a requirement to finish all of it before launch (see [03-ROADMAP.md](03-ROADMAP.md) Phase 5 for which subset ships first).

Each guide, when written, should cover: **what it is → why it exists → how it behaves internally → hands-on walkthrough with real commands → common pitfalls/gotchas → related commands/guides.**

---

## Module 0 — Orientation: What *Is* macOS

1. From NeXTSTEP to Darwin: the lineage of macOS (BSD, Mach, NeXT) — orientation, not nostalgia: explains why the next 9 modules are shaped the way they are.
2. The layer cake: Mach kernel → BSD layer → Darwin → XNU → Core OS → app frameworks → Aqua UI. One diagram-heavy guide, heavily cross-linked to everything below.
3. Where everything lives: `/`, `/System`, `/Library`, `/usr`, `/private`, `/Applications`, `/Volumes`, `~/Library` — the top-level map, with the "why is `/usr/bin` different from `/usr/local/bin`" question answered.
4. Apple Silicon vs Intel: what actually changed (Rosetta 2, the Secure Enclave, unified memory, kernel differences) for anyone following along on either architecture.

## Module 1 — The Shell & Terminal

5. zsh vs bash: why macOS switched, and what that changed for scripts and dotfiles.
6. The dotfile load order: `.zshenv` → `.zprofile` → `.zshrc` → `.zlogin` (and the bash equivalents) — a sequence diagram guide.
7. `PATH`, environment variables, and `launchctl setenv` — why a variable set in Terminal isn't visible to GUI apps.
8. Shell built-ins vs external commands (`type`, `which`, `command -v`) and why it matters.
9. Job control: `&`, `fg`, `bg`, `jobs`, `nohup`, `disown`, signals (`kill -l`, `SIGTERM` vs `SIGKILL`).
10. Pipes, redirection, and file descriptors (`>`, `>>`, `2>&1`, `/dev/null`, `tee`) with an animated data-flow diagram.
11. Globbing, brace expansion, and `zsh`'s extended glob qualifiers.
12. Terminal.app vs iTerm2 vs the built-in terminal in editors — what's actually different (and what isn't).

## Module 2 — The Filesystem, Deep Dive

13. APFS internals: containers, volumes, snapshots, clones (copy-on-write) — why "copying" a file on APFS can be instant.
14. HFS+ vs APFS: what changed and why (journaling, case-sensitivity options, crash protection).
15. inodes, hard links vs symlinks (`ln` vs `ln -s`), and what `stat` actually shows you.
16. File permissions deep dive: the `rwx` bits, octal notation, `chmod`, `chown`, `chgrp`, with the interactive permission-bit component.
17. ACLs (Access Control Lists) layered on top of POSIX permissions — `ls -le`, `chmod +a`.
18. Extended attributes (`xattr`) — the quarantine flag, `com.apple.quarantine`, resource forks' modern successor.
19. Spotlight metadata and `mdfind`/`mdls` — how search actually indexes your disk.
20. Disk utilities deep dive: `diskutil list/info/apfs`, mounting/unmounting, creating/resizing volumes and APFS containers from the command line.
21. `fsck_apfs`, Disk Utility First Aid, and what "repairing a disk" actually does.
22. Time Machine internals: how APFS snapshots make local Time Machine backups possible.
23. Finding and navigating: `find`, `mdfind`, `locate` (and why `locate` is mostly disabled by default on macOS).
24. Text processing toolkit: `grep`/`ripgrep`, `sed`, `awk`, `cut`, `sort`, `uniq`, `xargs` — a combined "pipeline patterns" guide with before/after examples.
25. Archives and compression: `tar`, `zip`/`unzip`, `ditto`, `hdiutil` (disk images, `.dmg` creation).
26. `rsync` deep dive: mirroring, `--delete`, dry runs, and why it's the backbone of many backup scripts.

## Module 3 — Processes, Memory & the Kernel

27. The Mach microkernel model vs a monolithic kernel — tasks, threads, and ports, at a conceptual level.
28. XNU: how Mach + BSD actually fit together in one kernel.
29. The process lifecycle: `fork`/`exec`, parent/child relationships, zombies and orphans — animated sequence diagram.
30. `ps`, `top`, `htop`, Activity Monitor — reading process state, CPU%, memory columns correctly (RSS vs VSZ vs "Memory" in Activity Monitor).
31. Signals in depth: the full signal table, trapping signals in scripts, why some processes ignore `SIGTERM`.
32. Virtual memory and paging on macOS: compressed memory, swap, purgeable memory — why "memory pressure" is a better metric than "free RAM."
33. App Nap, Power Nap, and background task throttling — why a backgrounded app's CPU use mysteriously drops.
34. XPC and inter-process communication — how sandboxed apps talk to privileged helpers.
35. `launchd` deep dive part 1: what replaced `init`, `cron`, and `inetd` all at once, and why.
36. `launchd` deep dive part 2: writing your own LaunchAgent/LaunchDaemon plist, `launchctl load/bootstrap/list`.
37. `cron` vs `launchd` scheduled jobs — when (rarely) `cron` is still the right tool.
38. `dtrace`/`dtruss` and `fs_usage`: watching what a process actually does at the syscall level.
39. `lsof`: what files/sockets/pipes a process has open, and why that's the first tool for "why won't this unmount."

## Module 4 — Networking

40. The TCP/IP stack on macOS, conceptually: interfaces, routing, DNS resolution order.
41. Network interfaces and locations: `ifconfig`, `networksetup`, `scutil --dns`, System Settings' "Network" pane mapped to its CLI equivalents.
42. DNS deep dive: `dig`, `nslookup`, `/etc/hosts`, `scutil --dns`, DNS caching (`dscacheutil -flushcache`).
43. `netstat`, `nettop`, `lsof -i`: who's talking to what, right now.
44. Wi-Fi internals from the command line: `airport` utility, signal diagnostics, joining/scanning networks via CLI.
45. The macOS firewall: Application Firewall (`socketfilterfw`) vs the underlying `pf` (packet filter) and when each is actually in play.
46. VPN configuration internals: `scutil --nc`, how System Settings VPN profiles map to config files.
47. `ssh` deep dive: keys, agents, config file (`~/.ssh/config`), port forwarding (local/remote/dynamic), `ssh-add`/Keychain integration.
48. File sharing protocols macOS speaks: AFP (legacy), SMB, NFS — mounting, `smbutil`, troubleshooting slow network shares.
49. `curl`/`httpie` for diagnosing web services, and reading an HTTP request/response like a packet diagram.
50. Bonjour/mDNS: how "AirDrop," "Printers," and `.local` hostnames find each other with zero configuration.

## Module 5 — Security & Privacy Internals

51. Gatekeeper and code signing: why downloaded apps get quarantined, `spctl`, `codesign -dv`.
52. System Integrity Protection (SIP): what it actually locks down, `csrutil status`, and why disabling it is rarely the right fix.
53. TCC (Transparency, Consent, and Control): the privacy-permission database behind every "App wants to access your Camera" prompt — `tccutil`.
54. Keychain internals: `security` command-line tool, keychain unlocking, where passwords/certs actually live.
55. FileVault and full-disk encryption: `fdesetup`, how the recovery key and APFS encryption interact.
56. Sandboxing: app containers (`~/Library/Containers`), entitlements, and reading an app's sandbox profile.
57. User accounts and `dscl`: how Directory Services stores local users/groups without `/etc/passwd`.
58. `sudo`, the admin group, and the principle of least privilege on a personal Mac.
59. Secure Enclave and Touch ID/Apple Watch unlock — what's hardware-backed vs software.

## Module 6 — System Configuration & Preferences

60. The `defaults` command and `.plist` files: how every System Settings toggle maps to a property list, with a "find the defaults key for X" methodology.
61. `plutil`: converting/validating plist files, binary vs XML plist format.
62. Login items and background items (the modern replacement for old-style LoginItems) — `launchctl` vs the General > Login Items UI.
63. System Settings internals tour: mapping major panes (Displays, Energy, Sharing, Privacy & Security) to the files/commands behind them.
64. Profiles and MDM basics: how managed/enterprise Macs get configured (useful context even for personal use).
65. Software Update internals: `softwareupdate` CLI, catalog URLs, deferring/forcing updates.
66. Package installation internals: `.pkg`/`.mpkg` structure, `installer` CLI, `pkgutil` for inspecting/forgetting installed packages.

## Module 7 — Package & Developer Tooling

67. Homebrew internals: taps, formulae, casks, where things actually get installed (`/opt/homebrew` vs `/usr/local`), and `brew doctor` diagnostics.
68. Xcode Command Line Tools: what they are, why half of Unix tooling on macOS depends on them, `xcode-select`.
69. Version managers done right: `asdf`/`mise`/language-specific managers and how they manipulate `PATH` under the hood.
70. Git on macOS specifics: the bundled Git vs Homebrew Git, credential helper/Keychain integration.
71. Containers and VMs on macOS: Docker Desktop vs native virtualization (`Virtualization.framework`), Apple Silicon considerations.

## Module 8 — Automation & Scripting

72. `osascript` and AppleScript basics: scripting other apps from the shell.
73. Shortcuts app from the command line: `shortcuts run`, and where Automator fits (or doesn't) anymore.
74. Writing a robust shell script: shebangs, `set -euo pipefail`, argument parsing, `trap` for cleanup.
75. Scheduling your own automation properly: packaging a script as a LaunchAgent instead of a cron job.
76. Unified Logging: `log show`, `log stream`, predicates — the modern replacement for scattered log files, and how to actually find the line you need.

## Module 9 — Troubleshooting Playbooks

(Shorter, task-oriented guides that cross-link heavily into the modules above — these are "I have a problem" entry points.)

77. "My Mac is slow" — a diagnostic flow using Activity Monitor, `top`, memory pressure, and disk I/O tools.
78. "This app won't quit / won't uninstall" — `lsof`, force-quit internals, finding every file an app left behind.
79. "A volume won't unmount" — `lsof`, `diskutil umount force`, understanding what's holding it open.
80. "Permission denied" troubleshooting tree — ownership, ACLs, SIP, TCC, sandboxing: which one is it?
81. "Why can't this Mac see that device/printer/share on the network" — a Bonjour/SMB/firewall diagnostic flow.
82. Safe-mode boot, recovery mode, and NVRAM/SMC resets — when and why each actually helps.

---

## Taxonomy (for the database `categories`/`tags`, see [04-DATA-MODEL.md](04-DATA-MODEL.md))

- **Modules** (10 above) map to the `categories` table — one row each, ordered, each with a slug (`shell`, `filesystem`, `processes-kernel`, `networking`, `security`, `system-config`, `dev-tooling`, `automation`, `troubleshooting`, `orientation`).
- **Difficulty** per guide: `beginner` / `intermediate` / `advanced` — set in frontmatter, shown as a badge.
- **Commands covered**: every guide lists the literal command names it teaches (e.g. `["chmod", "chown", "ls"]`) — this list is what populates the cross-referenced **Command Reference** (every command gets its own lookup entry aggregating which guides mention it, see Module-independent "Command Index" page).
- **Tags**: freeform, for cross-cutting concerns that don't fit one module (e.g. `apple-silicon`, `performance`, `troubleshooting`, `gui-vs-cli`).

## Content volume estimate

82 guides as scoped above, averaging ~1,200–2,000 words plus 1–3 diagrams/interactive components each. At a sustainable authoring pace (see Phase 5 in the roadmap) this is a multi-month backlog, not a weekend — the roadmap explicitly ships the app with a working pipeline and a *starter set* (≈12 guides, one full module) before committing to writing all 82.
