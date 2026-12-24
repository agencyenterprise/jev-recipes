import { Marked } from 'marked';
import ts from 'typescript';

export function preserveGeneratedLayout(path, previous, generated) {
  if (!previous || previous === generated) return generated;
  if (path.endsWith('.md')) return preserveUnchangedSections(previous, generated);
  if (path.endsWith('.json') && jsonContent(previous) === jsonContent(generated)) return previous;
  if (path.endsWith('.ts') && sameCode(previous, generated)) return previous;
  return generated;
}

const sectionPattern = /<!-- BEGIN GENERATED: ([\w-]+) -->([\s\S]*?)<!-- END GENERATED: \1 -->/g;

export function generatedSections(markdown) {
  const sections = new Map();
  for (const [block, name, body] of markdown.matchAll(sectionPattern))
    sections.set(name, { block, body });
  return sections;
}

function preserveUnchangedSections(previous, generated) {
  const originals = generatedSections(previous);
  return generated.replace(sectionPattern, (block, name, body) => {
    const original = originals.get(name);
    if (!original || original.block === block) return block;
    return markdownContent(original.body) === markdownContent(body) ? original.block : block;
  });
}

const markdown = new Marked({
  walkTokens(token) {
    if (token.type === 'text' && !token.escaped)
      token.text = token.text.replace(/[ \t\r\n]+/g, ' ');
    if (token.type !== 'code') return;
    if (token.lang === 'json') token.text = jsonContent(token.text);
    if (['ts', 'js', 'typescript', 'javascript'].includes(token.lang))
      token.text = codeContent(token.text);
  },
});

export function markdownContent(body) {
  return markdown.parse(body.trim());
}

function jsonContent(text) {
  try {
    return JSON.stringify(JSON.parse(text));
  } catch (error) {
    if (error instanceof SyntaxError) return text;
    throw error;
  }
}

export function sameCode(left, right) {
  return left === right || codeContent(left) === codeContent(right);
}

function codeContent(text) {
  const source = ts.createSourceFile('generated.ts', text, ts.ScriptTarget.Latest, true);
  if (source.parseDiagnostics.length) return text;

  function syntax(node) {
    if (ts.isIdentifier(node) || ts.isStringLiteral(node)) {
      if (ts.isPropertyAssignment(node.parent) && node.parent.name === node)
        return ['key', node.text];
      return [node.kind, node.text];
    }
    const children = node.getChildren(source);
    if (!children.length) return [node.kind, node.getText(source)];
    const last = children.at(-1).kind;
    const optionalPunctuation =
      last === ts.SyntaxKind.CommaToken ||
      (last === ts.SyntaxKind.SemicolonToken && children.length > 1);
    return [node.kind, (optionalPunctuation ? children.slice(0, -1) : children).map(syntax)];
  }

  const header = ts.getLeadingCommentRanges(text, 0)?.map(({ pos, end }) => text.slice(pos, end));
  return JSON.stringify([header, syntax(source)]);
}
