// Structured-data helpers shared by the reading pages.

export type QA = [question: string, answer: string];

/** schema.org FAQPage for a list of questions and answers shown on the page. */
export function faqLd(qas: QA[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: qas.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

/** schema.org HowTo for a list of named steps. */
export function howToLd(name: string, description: string, steps: [string, string][]) {
  return {
    '@type': 'HowTo',
    name,
    description,
    tool: [{ '@type': 'HowToTool', name: 'Bloom for Mac' }],
    step: steps.map(([n, t], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: t })),
  };
}
