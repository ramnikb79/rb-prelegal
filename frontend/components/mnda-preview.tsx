import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  markdown: string;
};

/**
 * Cover-page labels (### Purpose, ### Effective Date, ...) render as small
 * uppercase captions above their values, as in the design mockup.
 */
const components = {
  h1: (props: ComponentPropsWithoutRef<"h1">) => (
    <h1 className="text-center text-2xl font-bold tracking-tight text-zinc-900" {...props} />
  ),
  h3: (props: ComponentPropsWithoutRef<"h3">) => (
    <h3 className="mt-6 mb-1 text-xs font-semibold tracking-wider text-zinc-500 uppercase" {...props} />
  ),
};

export default function MndaPreview({ markdown }: Props) {
  return (
    <article className="prose prose-zinc max-w-none prose-p:text-zinc-800 prose-li:text-zinc-800 prose-table:text-sm">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </article>
  );
}
