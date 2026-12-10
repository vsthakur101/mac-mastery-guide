// Phase 1: static rendering only, proving the authoring API end to end.
// Phase 2 (docs/05-COMPONENT-SPEC.md) swaps the body for a Framer Motion
// typing/step-through animation without changing this component's props,
// so guide files written now don't need to change later.

type Step = { command: string; output?: string };

export function Terminal({
  prompt = "%",
  steps,
}: {
  prompt?: string;
  steps: Step[];
}) {
  return (
    <div className="my-6 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 text-sm shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-neutral-800 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
      </div>
      <div className="space-y-2 px-4 py-3 font-mono text-neutral-200">
        {steps.map((step, i) => (
          <div key={i}>
            <div className="flex gap-2">
              <span className="text-neutral-500">{prompt}</span>
              <span>{step.command}</span>
            </div>
            {step.output ? (
              <pre className="mt-1 whitespace-pre-wrap text-neutral-400">
                {step.output}
              </pre>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
