/**
 * lib/backedFacts.js — keeps the short facts on the page honest. A fact is shown only while
 * the phrase it comes from (or each of several) is still in the content, so an edit in the
 * dashboard removes it.
 *
 * @template {{ from: string | string[] }} Fact
 * @param {Fact[]} facts
 * @param {unknown} source the project, the list of roles, … that the facts are about
 * @returns {Fact[]}
 */
export function backedFacts(facts, source) {
  const text = textOf(source).toLowerCase();
  return facts.filter(({ from }) => [from].flat().every((phrase) => text.includes(phrase.toLowerCase())));
}

/** Every string inside a value, one per line, so that a phrase can't match across two fields. */
function textOf(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return Object.values(value).map(textOf).join("\n");
  return "";
}
