export const siteDocs = [
  'getting-started',
  'evaluation',
  'integrations',
  'gateway-validation',
  'coding-assistants',
  'changelog',
];

export function siteDocPath(name) {
  return name === 'changelog' ? 'CHANGELOG.md' : `docs/${name}.md`;
}
