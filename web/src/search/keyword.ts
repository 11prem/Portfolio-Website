export type Hit = { id: string; score: number }

const STOP = new Set(
  'a an and are as at be by do for from how i in is it its my of on or so that the this to was what when where which who with you your'.split(' '),
)

// Lower-case words, minus filler, with a plural "s" dropped so "pipelines" finds "pipeline".
const words = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.replace(/s$/, ''))

/**
 * The fallback when the model can't load: how much of the query's weight (rarer words count more) a passage
 * contains, 0..1. Ties go to the passage where the query words are denser.
 */
export function keywordSearch(q: string, items: { id: string; text: string }[], k = 5): Hit[] {
  const query = [...new Set(words(q))]
  if (!query.length) return []
  const docs = items.map((it) => words(it.text))
  const idf = new Map(query.map((w) => [w, Math.log(1 + items.length / (1 + docs.filter((d) => d.includes(w)).length))]))
  const total = [...idf.values()].reduce((a, b) => a + b, 0)
  return items
    .map((it, i) => {
      const found = query.filter((w) => docs[i].includes(w))
      const density = docs[i].filter((w) => idf.has(w)).length / (docs[i].length || 1)
      return { id: it.id, score: found.reduce((a, w) => a + idf.get(w)!, 0) / total, density }
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || b.density - a.density)
    .slice(0, k)
    .map(({ id, score }) => ({ id, score }))
}
