import { notFound } from "next/navigation";
import { Callout, Pitfall } from "@/components/mdx/callout";
import { Terminal } from "@/components/mdx/terminal";
import { Mermaid } from "@/components/mdx/mermaid";
import { Explain, Bit } from "@/components/mdx/explain";
import { CommandRef } from "@/components/mdx/command-ref";
import { PermissionBits } from "@/components/mdx/permission-bits";
import { FileTreeAnimated } from "@/components/mdx/file-tree-animated";

// Not linked from the nav — dev-only regression check for every MDX
// component (docs/03-ROADMAP.md Phase 2, docs/05-COMPONENT-SPEC.md).
// Exercise every component here when its implementation changes.
export const instant = false;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function ComponentsShowcasePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-6 py-10">
      <h1 className="text-2xl font-semibold">Component showcase</h1>
      <p className="text-sm text-muted-foreground">
        Dev-only. Every MDX component with sample data — see
        docs/05-COMPONENT-SPEC.md.
      </p>

      <Section title="Callout / Pitfall">
        <Callout type="tip">A tip callout.</Callout>
        <Callout type="warning">A warning callout.</Callout>
        <Pitfall>A common-mistake callout.</Pitfall>
      </Section>

      <Section title="Terminal — step mode, copyable">
        <Terminal
          prompt="alice@macbook ~ %"
          copyable
          steps={[
            { command: "pwd", output: "/Users/alice" },
            { command: "ls", output: "Desktop\nDocuments\nscript.sh" },
          ]}
        />
      </Section>

      <Section title="Terminal — autoplay">
        <Terminal
          prompt="alice@macbook ~ %"
          mode="autoplay"
          steps={[
            { command: "whoami", output: "alice" },
            { command: "echo $SHELL", output: "/bin/zsh" },
          ]}
        />
      </Section>

      <Section title="Mermaid">
        <Mermaid
          chart={`flowchart LR\n  A[Start] --> B{Decision}\n  B -- yes --> C[Do thing]\n  B -- no --> D[Do other thing]`}
        />
      </Section>

      <Section title="Explain / Bit">
        <Explain of="644">
          <Bit position="owner" value="rw-" meaning="read + write, no execute" />
          <Bit position="group" value="r--" meaning="read only" />
          <Bit position="other" value="r--" meaning="read only" />
        </Explain>
      </Section>

      <Section title="CommandRef">
        <p>
          Run <CommandRef name="chmod" /> to change permissions, or{" "}
          <CommandRef name="does-not-exist" /> to see the missing-command
          fallback (check the server console for a warning).
        </p>
      </Section>

      <Section title="PermissionBits">
        <PermissionBits initial="rwxr-xr-x" />
      </Section>

      <Section title="FileTreeAnimated">
        <FileTreeAnimated
          root="/Users/alice"
          tree={[
            {
              name: "Library",
              type: "dir",
              children: [
                { name: "Containers", type: "dir" },
                { name: "Preferences", type: "dir" },
              ],
            },
            { name: "Desktop", type: "dir" },
            { name: "script.sh", type: "file" },
          ]}
          highlight={["Library/Containers"]}
          expandedByDefault={["Library"]}
        />
      </Section>
    </div>
  );
}
