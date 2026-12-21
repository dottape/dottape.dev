import assert from 'node:assert/strict';
import { parseFragment } from 'parse5';

export function assertNoElements(html, ...names) {
  function visit(node) {
    assert.ok(!names.includes(node.tagName), 'Unexpected element: ' + node.tagName);
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(parseFragment(html));
}
