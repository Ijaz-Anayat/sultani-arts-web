"use client";

import { useState } from "react";
import { HOME_FAQS } from "@/lib/home-atelier-data";

export function Faq() {
  const [open, setOpen] = useState(() => HOME_FAQS.map((_, index) => index === 0));

  return (
    <section className="faq">
      <h2>Good to know</h2>
      <div className="ql">
        {HOME_FAQS.map(([question, answer], index) => {
          const panelId = `a${index}`;
          const expanded = open[index];
          return (
            <div className="q" key={question}>
              <h3 style={{ font: "inherit", letterSpacing: 0 }}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() =>
                    setOpen((current) =>
                      current.map((value, i) => (i === index ? !value : value)),
                    )
                  }
                >
                  {question}
                </button>
              </h3>
              <div id={panelId} className={expanded ? "o" : undefined}>
                <p>{answer}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
