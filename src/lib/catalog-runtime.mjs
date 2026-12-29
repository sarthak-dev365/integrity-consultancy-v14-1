import { categoryOptions, subjects, locations, fields } from './catalog.mjs';
import { publicRecords } from './records.mjs';
export async function getCatalog() {
  try {
    const [cats, subs] = await Promise.all([publicRecords('category'), publicRecords('subject')]);
    return {
      categories: cats.map((r) => r.title).sort(),
      subjects: subs.map((r) => r.title).sort(),
      locations,
    };
  } catch {
    return { categories: categoryOptions, subjects, locations };
  }
}
export function fieldsWithCatalog(catalog) {
  return Object.fromEntries(
    Object.entries(fields).map(([kind, definitions]) => [
      kind,
      definitions.map((f) =>
        f.name === 'category'
          ? { ...f, options: catalog.categories }
          : ['subject', 'subjects'].includes(f.name)
            ? { ...f, options: catalog.subjects }
            : f,
      ),
    ]),
  );
}
