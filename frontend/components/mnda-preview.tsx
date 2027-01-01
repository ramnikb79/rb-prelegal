import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  markdown: string;
};

/**
 * Cover-page labels (### Purpose, ### Effective Date, ...) render as small
 * uppercase captions above their values, the way the printed document reads.
 */
const components = {
  h1: (props: ComponentPropsWithoutRef<"h1">) => (
    <h1 className="text-center text-2xl font-bold tracking-tight text-navy" {...props} />
  ),
  h2: (props: ComponentPropsWithoutRef<"h2">) => (
    <h2 className="mt-8 text-lg font-bold text-navy" {...props} />
  ),
  h3: (props: ComponentPropsWithoutRef<"h3">) => (
    <h3 className="mt-6 mb-1 text-xs font-bold tracking-widest text-brand uppercase" {...props} />
  ),
};

export default function MndaPreview({ markdown }: Props) {
  return (
    <div className="px-6 py-6">
      <article className="document-paper prose prose-slate mx-auto max-w-[46rem] rounded-xl border border-slate-200 bg-white px-8 py-10 shadow-sm prose-p:text-slate-800 prose-li:text-slate-800 prose-table:text-sm prose-th:text-navy">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {markdown}
        </ReactMarkdown>
      </article>
    </div>
  );
}
