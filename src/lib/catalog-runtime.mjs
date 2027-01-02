import { categoryOptions, jobCategoryOptions, subjects, locations, fields } from './catalog.mjs';
import { cache } from 'react';
import { publicRecords } from './records.mjs';
export const getCatalog=cache(async function getCatalog() {
  try {
    const [cats, subs] = await Promise.all([publicRecords('category'), publicRecords('subject')]);
    return {
      categories: [...new Set([...categoryOptions, ...cats.map((r) => r.title)])].sort(),
      subjects: [...new Set([...subjects, ...subs.map((r) => r.title)])].sort(),
      locations,
    };
  } catch {
    return { categories: categoryOptions, subjects, locations };
  }
});
export function fieldsWithCatalog(catalog) {
  return Object.fromEntries(
    Object.entries(fields).map(([kind, definitions]) => [
      kind,
      definitions.map((f) =>
        f.name === 'category'
          ? { ...f, options: kind === 'job'
              ? [...new Set([...jobCategoryOptions, ...catalog.categories.filter((value) => value !== 'JEE Main & Advanced')])]
              : catalog.categories }
          : ['subject', 'subjects'].includes(f.name)
            ? { ...f, options: catalog.subjects }
            : f,
      ),
    ]),
  );
}
