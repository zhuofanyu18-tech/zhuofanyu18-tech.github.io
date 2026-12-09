const sources = import.meta.glob('../projects/*.md', { eager: true });

export const projects = Object.entries(sources)
  .map(([path, source]) => ({
    slug: path.split('/').at(-1).replace(/\.md$/, ''),
    ...source.frontmatter,
    Content: source.Content,
  }))
  .sort((a, b) => a.order - b.order);
