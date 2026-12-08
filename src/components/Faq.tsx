"use client";

import { useEffect, useState } from "react";
import { DEFAULT_FAQS, subscribeFaqs, type FaqItem } from "@/lib/faq";

export function Faq() {
  const [items, setItems] = useState<FaqItem[]>(() =>
    DEFAULT_FAQS.map((item) => ({ ...item })),
  );

  useEffect(() => {
    return subscribeFaqs(
      (next) => setItems(next.items),
      () => {},
    );
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      id="faq"
      className="mx-auto w-full max-w-[1728px] border-t border-white/20 px-4 py-12 sm:px-6 sm:py-16 md:px-10 md:py-24 lg:px-16"
    >
      <h2 className="font-[family-name:var(--font-bebas)] text-[clamp(2rem,7vw,5.5rem)] leading-[1.05] text-white">
        FAQ
      </h2>
      <p className="mt-4 max-w-3xl font-[family-name:var(--font-ibm-plex)] text-base leading-relaxed text-white sm:mt-6 sm:text-lg md:text-2xl">
        The tab, the pack, and your order.
      </p>

      <div className="mx-auto mt-8 max-w-4xl border-t border-white/15 sm:mt-12">
        {items.map((item) => (
          <details key={item.id} className="group border-b border-white/15">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon sm:py-6 [&::-webkit-details-marker]:hidden">
              <span className="font-[family-name:var(--font-anton)] text-base uppercase leading-snug tracking-wide text-white sm:text-lg md:text-xl">
                {item.question}
              </span>
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center border border-neon/50 font-[family-name:var(--font-anton)] text-xl leading-none text-neon transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="max-w-3xl whitespace-pre-wrap pb-6 font-[family-name:var(--font-ibm-plex)] text-sm leading-relaxed text-text-dim sm:pb-8 sm:text-base md:text-lg">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
