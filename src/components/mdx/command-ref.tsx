import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { commands } from "@/db/schema";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Inline, hoverable link from prose to the Command Reference — see
// docs/05-COMPONENT-SPEC.md. Server Component (async DB lookup); the
// Tooltip it renders is a Client Component, which is fine the other way
// around (a Server Component may render Client Component children).
//
// The /commands/[name] destination page is a Phase 3 deliverable (Command
// Reference index, docs/03-ROADMAP.md) — this component links there
// already so no guide content needs to change once that page exists.
export async function CommandRef({ name }: { name: string }) {
  const [command] = await db
    .select()
    .from(commands)
    .where(eq(commands.name, name));

  if (!command) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `<CommandRef name="${name}"> has no matching row in the commands table — ` +
          `add "${name}" to some guide's frontmatter \`commands\` list and run \`npm run sync-content\`.`,
      );
    }
    return <code className="rounded bg-muted px-1 py-0.5 font-mono">{name}</code>;
  }

  const linkClassName =
    "rounded bg-muted px-1 py-0.5 font-mono text-foreground underline decoration-dotted underline-offset-2";

  if (!command.shortDescription) {
    return (
      <Link href={`/commands/${command.name}`} className={linkClassName}>
        {command.name}
      </Link>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Link href={`/commands/${command.name}`} className={linkClassName} />}
      >
        {command.name}
      </TooltipTrigger>
      <TooltipContent>{command.shortDescription}</TooltipContent>
    </Tooltip>
  );
}
