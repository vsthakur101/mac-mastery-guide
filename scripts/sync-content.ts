// Syncs Velite's build output (.velite/guides.json) into SQLite.
// See docs/04-DATA-MODEL.md §3.
//
// categories/guides/commands/tags are upserted by their natural key (slug
// or name), not wiped and reinserted — bookmarks/progress/notes reference
// guides.id by foreign key, and a wipe-and-reinsert would hand every guide
// a fresh autoincrement id on every run, silently breaking (or, with that
// FK, outright failing) all existing user-local data. guideTags/
// guideCommands/guideRelated are pure join tables with nothing referencing
// them, so those are still safely rebuilt from scratch each run.
import { eq, sql } from "drizzle-orm";
import { guides as compiledGuides } from "../.velite";
import { db, sqlite } from "../src/db/client";
import {
  bookmarks,
  categories,
  commands,
  guideCommands,
  guideRelated,
  guides,
  guideTags,
  notes,
  progress,
  tags,
} from "../src/db/schema";

// Hand-curated, not derived from guide content — see docs/05-COMPONENT-SPEC.md
// on <CommandRef>. Only commands actually referenced by a guide need an
// entry; anything missing here just renders without a description.
const COMMAND_DESCRIPTIONS: Record<string, string> = {
  chmod: "Change a file or directory's permission bits or ACL entries.",
  chown: "Change a file's owning user (and optionally group).",
  chgrp: "Change a file's owning group.",
  ls: "List directory contents, with flags to reveal permissions, ACLs, and more.",
  stat: "Print detailed filesystem metadata for a file.",
  sudo: "Run a command as another user, most often the superuser (root).",
  xattr: "Inspect, add, or remove a file's extended attributes.",
  codesign: "Inspect or create a code signature for an app or binary.",
  spctl: "Query or configure Gatekeeper's code-signing policy decisions.",
  zsh: "The Z shell — macOS's default interactive shell since Catalina.",
  bash: "The Bourne-again shell — Unix's long-time default, macOS's until Catalina.",
  chsh: "Change a user's login shell.",
  echo: "Print its arguments (and often the value of an expanded variable).",
  uname: "Print basic system identification, including the kernel name and architecture.",
  sw_vers: "Print the macOS product name, version, and build number.",
  kextstat: "List currently loaded kernel extensions.",
  launchctl: "Interact with launchd — load, start, stop, or inspect services and environment variables.",
  find: "Search a directory tree for files matching a condition (name, type, size, and more).",
  arch: "Print, or re-exec under, a specific CPU architecture (e.g. force Rosetta's x86_64 translation).",
  sysctl: "Read or write kernel state and hardware information at runtime.",
  export: "Mark a shell variable as an environment variable, inherited by child processes.",
  env: "Print the current environment, or run a command with a modified one.",
  type: "Report whether a name is a shell builtin, alias, function, or external command.",
  which: "Print the path to the external command a name would run, by searching PATH.",
  command: "Run a command as given, bypassing any shell function or alias of the same name.",
  cd: "Change the shell's current working directory.",
  jobs: "List the background and suspended jobs in the current shell session.",
  fg: "Bring a background or suspended job into the foreground.",
  bg: "Resume a suspended job in the background.",
  nohup: "Run a command immune to the hangup signal, so it survives the terminal closing.",
  disown: "Remove a job from the shell's job table so the shell won't signal it on exit.",
  kill: "Send a signal (SIGTERM by default) to a process, identified by PID or job number.",
  tee: "Read stdin and write it to both stdout and one or more files.",
  cat: "Concatenate and print the contents of one or more files.",
  setopt: "Turn on a zsh shell option, such as extended_glob.",
  tmux: "A terminal multiplexer — manage detachable sessions, windows, and panes independent of the terminal app.",
  diskutil: "List, inspect, mount, unmount, and manage disks, partitions, and APFS containers/volumes.",
  cp: "Copy files or directories — instant and space-free on APFS via copy-on-write cloning.",
  du: "Report disk usage for files and directories.",
  ln: "Create a hard link (default) or, with -s, a symbolic link.",
  mdfind: "Search Spotlight's index by filename, content, or metadata attribute.",
  mdls: "List every Spotlight-indexed metadata attribute for a file.",
  mdutil: "Enable, disable, or check the status of Spotlight indexing for a volume.",
  fsck_apfs: "Check (and optionally repair) an unmounted APFS volume's filesystem consistency.",
  tmutil: "Manage Time Machine: local snapshots, exclusions, and backup status.",
  grep: "Search text for lines matching a pattern.",
  sed: "Perform find-and-replace and other line-by-line text transformations.",
  awk: "Process text as fields/columns — filter, compute, and reformat in one line.",
  cut: "Extract specific fields or character ranges from each line.",
  sort: "Sort lines of text.",
  uniq: "Collapse or count adjacent duplicate lines.",
  xargs: "Build and run commands from standard input, one set of arguments at a time.",
  tar: "Create, extract, or list a (optionally compressed) tape-archive-format bundle.",
  zip: "Create a cross-platform zip archive (doesn't preserve macOS-specific metadata).",
  ditto: "Copy files/directories or build archives while preserving macOS-specific metadata.",
  hdiutil: "Create, attach, detach, and otherwise manage macOS disk images (.dmg).",
  rsync: "Synchronize files or directories, transferring only what's changed.",
  ps: "Take a snapshot of running processes and their states.",
  top: "Show a live, refreshing view of processes sorted by resource use.",
  htop: "A third-party, friendlier alternative to top (not shipped with macOS).",
  footprint: "Break down the memory a process is charged for.",
  lsmp: "List the Mach port rights held by a process.",
  kmutil: "Inspect and manage kernel extensions and kernel collections.",
  trap: "Run a shell command when the shell receives a signal or exits.",
  vm_stat: "Print virtual memory statistics, counted in pages.",
  memory_pressure: "Report how much memory pressure the system is under.",
  taskpolicy: "Run or move a process under a lower or different scheduling policy.",
  caffeinate: "Keep the Mac from sleeping while a command runs.",
  pmset: "Read and change power management settings.",
  plutil: "Check, print, or convert property list files.",
  crontab: "Install, edit, or list a user's cron schedule.",
  fs_usage: "Show filesystem and network system calls as they happen.",
  dtruss: "Trace a process's system calls using DTrace.",
  sample: "Record a process's call stacks to see where it spends time.",
  lsof: "List open files, sockets, and pipes, and which processes hold them.",
  locate: "Look up file names in a prebuilt database (off by default on macOS).",
  ipconfig: "Query or set low-level IP configuration for an interface.",
  route: "Look up or change entries in the kernel's routing table.",
  netstat: "Show routing tables, sockets, and network statistics.",
  ping: "Send echo requests to see whether a host answers, and how fast.",
  networksetup: "Read and change the settings in the Network pane from the command line.",
  ifconfig: "Show and configure network interfaces.",
  scutil: "Inspect the system configuration: network state, DNS, VPN, and host names.",
  dig: "Send DNS queries directly to a server and show the full answer.",
  nslookup: "Look up a name or address with a DNS query.",
  dscacheutil: "Query the system's directory and name caches, or flush them.",
  killall: "Send a signal to processes by name.",
  nettop: "Show live network traffic per process and connection.",
  system_profiler: "Report detailed hardware and software information.",
  wdutil: "Collect Wi-Fi information and diagnostics.",
  socketfilterfw: "Read and change the Application Firewall's settings.",
  pfctl: "Control the pf packet filter and inspect its rules.",
  ssh: "Log in to or run commands on another machine over an encrypted connection.",
  "ssh-keygen": "Create and manage SSH key pairs.",
  "ssh-add": "Add keys to the SSH agent, or list the ones it holds.",
  mount_smbfs: "Mount an SMB share onto a folder.",
  mount_nfs: "Mount an NFS export onto a folder.",
  smbutil: "Inspect SMB servers and mounted shares.",
  curl: "Transfer data to or from a URL; show requests, responses, and timing.",
  networkQuality: "Measure the speed and responsiveness of your internet connection.",
  "dns-sd": "Browse, look up, and advertise Bonjour services.",
  csrutil: "Show the state of System Integrity Protection, or change it from recovery.",
  mount: "List mounted volumes and their options, or mount one.",
  tccutil: "Reset the privacy decisions apps have been given.",
  security: "Work with keychains, certificates, and saved passwords.",
  fdesetup: "Check and manage FileVault disk encryption.",
  sysadminctl: "Manage user accounts and their secure tokens.",
  dscl: "Read and change records in Directory Services, such as users and groups.",
  id: "Print a user's numeric ID and group memberships.",
  dseditgroup: "Check or change the members of a group.",
  visudo: "Edit the sudoers policy with a syntax check before saving.",
  bioutil: "Read and change Touch ID settings.",
  defaults: "Read and write the preference settings apps and macOS store.",
  sfltool: "Inspect login item and shared file list records.",
  open: "Open a file, folder, app, or settings pane as the Finder would.",
  sharing: "List and manage shared folders.",
  profiles: "Show configuration profiles and management enrollment.",
  softwareupdate: "List, download, and install Apple software updates.",
  pkgutil: "Inspect installer packages and the receipts they leave.",
  installer: "Install a .pkg package from the command line.",
  brew: "Install and manage software with Homebrew.",
  "xcode-select": "Choose which developer tools directory is active.",
  xcrun: "Find or run a tool from the active developer directory.",
  mise: "Install and switch versions of languages and tools (third-party).",
  git: "Track changes to files and share them between repositories.",
  docker: "Build and run containers (third-party).",
  osascript: "Run AppleScript or JavaScript for Automation from the shell.",
  sdef: "Print an app's scripting dictionary.",
  shortcuts: "Run and list your shortcuts.",
  automator: "Run an Automator workflow.",
  getopts: "Parse a script's single-letter options.",
  logger: "Write a message to the system log.",
  log: "Search and stream the unified log.",
  iostat: "Report disk and processor activity.",
  df: "Show free space on mounted filesystems.",
  pgrep: "Find processes by name.",
  chflags: "Change file flags such as the user lock.",
  nc: "Open or test network connections to a port.",
  nvram: "Read and change firmware variables.",
};

// Mirrors docs/02-CONTENT-OUTLINE.md's taxonomy and ordering.
const MODULES: { slug: string; title: string; order: number }[] = [
  { slug: "orientation", title: "Orientation: What Is macOS", order: 0 },
  { slug: "shell", title: "The Shell & Terminal", order: 1 },
  { slug: "filesystem", title: "The Filesystem, Deep Dive", order: 2 },
  { slug: "processes-kernel", title: "Processes, Memory & the Kernel", order: 3 },
  { slug: "networking", title: "Networking", order: 4 },
  { slug: "security", title: "Security & Privacy Internals", order: 5 },
  { slug: "system-config", title: "System Configuration & Preferences", order: 6 },
  { slug: "dev-tooling", title: "Package & Developer Tooling", order: 7 },
  { slug: "automation", title: "Automation & Scripting", order: 8 },
  { slug: "troubleshooting", title: "Troubleshooting Playbooks", order: 9 },
];

function run() {
  const now = new Date().toISOString();

  db.transaction((tx) => {
    const categoryIdBySlug = new Map<string, number>();
    for (const mod of MODULES) {
      const [row] = tx
        .insert(categories)
        .values({ slug: mod.slug, title: mod.title, order: mod.order })
        .onConflictDoUpdate({
          target: categories.slug,
          set: { title: mod.title, order: mod.order },
        })
        .returning({ id: categories.id })
        .all();
      categoryIdBySlug.set(mod.slug, row.id);
    }

    const tagIdBySlug = new Map<string, number>();
    const commandIdByName = new Map<string, number>();
    const guideIdBySlug = new Map<string, number>();
    const seenGuideSlugs = new Set<string>();

    for (const guide of compiledGuides) {
      const categoryId = categoryIdBySlug.get(guide.module);
      if (!categoryId) {
        throw new Error(
          `Guide "${guide.slug}" has unknown module "${guide.module}" — check MODULES in scripts/sync-content.ts`,
        );
      }
      seenGuideSlugs.add(guide.slug);

      const guideValues = {
        slug: guide.slug,
        title: guide.title,
        categoryId,
        order: guide.order,
        difficulty: guide.difficulty,
        summary: guide.summary,
        excerpt: guide.excerpt,
        readingTimeMinutes: Math.max(
          1,
          Math.round(guide.metadata.readingTime),
        ),
        status: guide.status,
        lastVerified: guide.lastVerified,
        updatedAt: now,
      };
      const [row] = tx
        .insert(guides)
        .values(guideValues)
        .onConflictDoUpdate({ target: guides.slug, set: guideValues })
        .returning({ id: guides.id })
        .all();
      guideIdBySlug.set(guide.slug, row.id);

      // This guide's tag/command links are rebuilt from scratch below —
      // cheap, and nothing references guideTags/guideCommands rows, so
      // there's no stability requirement for them like there is for guides.
      tx.delete(guideTags).where(eq(guideTags.guideId, row.id)).run();
      tx.delete(guideCommands).where(eq(guideCommands.guideId, row.id)).run();

      for (const tagSlug of guide.tags) {
        let tagId = tagIdBySlug.get(tagSlug);
        if (!tagId) {
          const [tagRow] = tx
            .insert(tags)
            .values({ slug: tagSlug, label: tagSlug })
            .onConflictDoUpdate({
              target: tags.slug,
              set: { label: tagSlug },
            })
            .returning({ id: tags.id })
            .all();
          tagId = tagRow.id;
          tagIdBySlug.set(tagSlug, tagId);
        }
        tx.insert(guideTags).values({ guideId: row.id, tagId }).run();
      }

      for (const commandName of guide.commands) {
        let commandId = commandIdByName.get(commandName);
        if (!commandId) {
          const shortDescription = COMMAND_DESCRIPTIONS[commandName] ?? null;
          const [cmdRow] = tx
            .insert(commands)
            .values({ name: commandName, shortDescription })
            .onConflictDoUpdate({
              target: commands.name,
              set: { shortDescription },
            })
            .returning({ id: commands.id })
            .all();
          commandId = cmdRow.id;
          commandIdByName.set(commandName, commandId);
        }
        tx.insert(guideCommands).values({ guideId: row.id, commandId }).run();
      }
    }

    // `related` needs every guide row to already exist, so it's a second
    // pass — rebuilt from scratch per guide, same reasoning as above.
    for (const guide of compiledGuides) {
      const guideId = guideIdBySlug.get(guide.slug)!;
      tx.delete(guideRelated).where(eq(guideRelated.guideId, guideId)).run();
      for (const relatedSlug of guide.related) {
        const relatedGuideId = guideIdBySlug.get(relatedSlug);
        if (!relatedGuideId) {
          console.warn(
            `Guide "${guide.slug}" lists related slug "${relatedSlug}" which doesn't exist (yet) — skipping.`,
          );
          continue;
        }
        tx.insert(guideRelated).values({ guideId, relatedGuideId }).run();
      }
    }

    // A guide removed from content entirely (no longer compiled) is
    // actually deleted — cascading its bookmarks/progress/notes too, since
    // once the guide is gone, personal data about it no longer means
    // anything. This is the one case where user-local data does change as
    // a direct result of a content sync, and it's deliberate.
    const staleGuides = tx
      .select({ id: guides.id, slug: guides.slug })
      .from(guides)
      .all()
      .filter((g) => !seenGuideSlugs.has(g.slug));
    for (const stale of staleGuides) {
      tx.delete(bookmarks).where(eq(bookmarks.guideId, stale.id)).run();
      tx.delete(progress).where(eq(progress.guideId, stale.id)).run();
      tx.delete(notes).where(eq(notes.guideId, stale.id)).run();
      tx.delete(guideTags).where(eq(guideTags.guideId, stale.id)).run();
      tx.delete(guideCommands).where(eq(guideCommands.guideId, stale.id)).run();
      tx.delete(guideRelated).where(eq(guideRelated.guideId, stale.id)).run();
      tx
        .delete(guideRelated)
        .where(eq(guideRelated.relatedGuideId, stale.id))
        .run();
      tx.delete(guides).where(eq(guides.id, stale.id)).run();
    }

    // tags/commands aren't referenced by any user-local table, so — unlike
    // guides — pruning ones no guide links to anymore is safe, and keeps a
    // command renamed or removed from a guide's frontmatter from lingering
    // on /commands forever.
    tx.run(
      sql`DELETE FROM ${tags} WHERE id NOT IN (SELECT DISTINCT tag_id FROM ${guideTags})`,
    );
    tx.run(
      sql`DELETE FROM ${commands} WHERE id NOT IN (SELECT DISTINCT command_id FROM ${guideCommands})`,
    );
  });

  // Rebuild the FTS index from scratch — simplest approach at this content
  // volume (see docs/04-DATA-MODEL.md §2). `guides_fts` is a standalone FTS5
  // table (see scripts/migrate.ts), so a blanket delete is always safe —
  // its guide_id values are just copied alongside title/summary/excerpt,
  // not a foreign key, so there's no analogous stability concern here.
  sqlite.exec(`DELETE FROM guides_fts;`);
  sqlite.exec(`
    INSERT INTO guides_fts (guide_id, title, summary, excerpt)
    SELECT id, title, summary, excerpt FROM guides;
  `);

  console.log(`Synced ${compiledGuides.length} guide(s) into data/app.db.`);
}

run();
