import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { LANDING_FAQS } from "./landingData.js";

export const LandingFaq: React.FC = () => {
  const [expanded, setExpanded] = useState<React.Key | null>(LANDING_FAQS[0].id);

  return (
    <section
      id="faq"
      className="py-16 md:py-20 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-12 gap-10 items-start scroll-mt-16"
    >
      <div className="lg:col-span-4">
        <BlurFade inView inViewMargin="-40px" duration={0.4}>
          <h2 className="text-2xl sm:text-[30px] font-semibold tracking-[-0.025em] text-content-primary mb-3">
            Common questions
          </h2>
          <p className="text-sm sm:text-[15px] text-content-secondary leading-relaxed">
            Straight answers on verification accuracy, authentication separation, and resume
            export safety.
          </p>
        </BlurFade>
      </div>

      <div className="lg:col-span-8">
        <BlurFade inView inViewMargin="-40px" delay={0.08} duration={0.4}>
          <Accordion
            className="border border-border-strong/50 rounded-xl bg-surface-canvas divide-y divide-border-subtle overflow-hidden shadow-subtle"
            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
            expandedValue={expanded}
            onValueChange={setExpanded}
          >
            {LANDING_FAQS.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left text-sm sm:text-[15px] font-semibold text-content-primary hover:bg-surface-subtle transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue/40">
                  <span>{item.question}</span>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-content-secondary transition-transform duration-200 group-data-[expanded]:rotate-180"
                  />
                </AccordionTrigger>
                <AccordionContent className="overflow-hidden">
                  <div className="px-5 sm:px-6 pb-5 pt-1 text-sm sm:text-[15px] text-content-secondary leading-relaxed">
                    {item.answer}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </BlurFade>
      </div>
    </section>
  );
};
