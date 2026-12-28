// A very small DOM, just enough for the translation layer.
//
// The panels are built as HTML strings and handed to innerHTML, so the only way
// to check what a child actually sees is to render them. Under Node there is no
// document, and the translation layer needs only four things from a node: its
// type, its text, its children, and attribute access. That is the whole surface
// below.
//
// It is deliberately not a browser: no layout, no CSS, no events. A test that
// needs those should use a real browser instead of growing this file.

const ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0'}

function decode(text) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, name) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X'
        ? parseInt(name.slice(2), 16)
        : parseInt(name.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : all
    }
    return ENTITIES[name.toLowerCase()] ?? all
  })
}

// The translation layer rebuilds sentences with insertBefore/removeChild and
// createTextNode, so the detached tree has to support the same editing calls a
// browser node does. There is only ever one document here, and it exists so
// ownerDocument is never undefined.
const DOCUMENT = {
  createTextNode(value) { return makeText(value) },
  createElement(tagName) { return makeElement(tagName) }
}

function makeElement(tagName) {
  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    childNodes: [],
    attrs: new Map(),
    isConnected: true,
    ownerDocument: DOCUMENT,
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null },
    setAttribute(name, value) { this.attrs.set(name, String(value)) },
    insertBefore(node, before) {
      // A browser treats inserting a node in front of itself as a no-op, and the
      // translation layer relies on that when a sentence is one text node.
      if (node === before) return node
      // Inserting a node that is already here moves it, as a browser does.
      const already = this.childNodes.indexOf(node)
      if (already >= 0) this.childNodes.splice(already, 1)
      const at = before == null ? -1 : this.childNodes.indexOf(before)
      if (at < 0) this.childNodes.push(node)
      else this.childNodes.splice(at, 0, node)
      node.parentNode = this
      return node
    },
    removeChild(node) {
      const at = this.childNodes.indexOf(node)
      if (at >= 0) this.childNodes.splice(at, 1)
      node.parentNode = null
      return node
    },
    get textContent() { return this.childNodes.map(n => n.textContent).join('') },
    get innerHTML() { return this.childNodes.map(serialize).join('') }
  }
}

function makeText(value) {
  return {
    nodeType: 3,
    nodeValue: value,
    isConnected: true,
    parentNode: null,
    ownerDocument: DOCUMENT,
    get textContent() { return this.nodeValue }
  }
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])

// parse builds a detached tree. The root it returns is a container, which is
// what innerHTML produces: the caller's element with the markup inside it.
export function parse(html) {
  const root = makeElement('div')
  const stack = [root]
  let i = 0
  const top = () => stack[stack.length - 1]
  // Text nodes remember their parent too: the translation layer decides what to
  // remove by asking, and a detached string would look like it belonged nowhere.
  const put = (node) => {
    const parent = top()
    node.parentNode = parent
    parent.childNodes.push(node)
    return node
  }

  while (i < html.length) {
    const lt = html.indexOf('<', i)
    if (lt < 0) {
      put(makeText(decode(html.slice(i))))
      break
    }
    if (lt > i) put(makeText(decode(html.slice(i, lt))))
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt)
      i = end < 0 ? html.length : end + 3
      continue
    }
    if (html.startsWith('<!', lt)) {
      const end = html.indexOf('>', lt)
      i = end < 0 ? html.length : end + 1
      continue
    }
    const close = html.indexOf('>', lt)
    if (close < 0) {
      put(makeText(decode(html.slice(lt))))
      break
    }
    let tag = html.slice(lt + 1, close)
    const selfClosing = tag.endsWith('/')
    if (selfClosing) tag = tag.slice(0, -1)
    i = close + 1
    if (tag[0] === '/') {
      const name = tag.slice(1).trim().toUpperCase()
      for (let depth = stack.length - 1; depth > 0; depth--) {
        if (stack[depth].tagName === name) { stack.length = depth; break }
      }
      continue
    }
    const space = tag.search(/[\s/]/)
    const name = (space < 0 ? tag : tag.slice(0, space)).trim()
    const element = makeElement(name)
    const rest = space < 0 ? '' : tag.slice(space)
    for (const found of rest.matchAll(/([^\s=/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
      const value = found[2] == null ? '' : found[2].replace(/^["']|["']$/g, '')
      element.attrs.set(found[1].toLowerCase(), decode(value))
    }
    put(element)
    if (!selfClosing && !VOID.has(name.toLowerCase())) stack.push(element)
  }
  return root
}

export function serialize(node) {
  if (node.nodeType === 3) {
    return node.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  const attrs = [...node.attrs].map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('')
  const tag = node.tagName.toLowerCase()
  if (VOID.has(tag)) return `<${tag}${attrs}>`
  return `<${tag}${attrs}>${node.childNodes.map(serialize).join('')}</${tag}>`
}

// textOf is the string a reader sees: every text run in document order, with
// the markup dropped. It is what a language check should look at, because a
// child never reads a tag.
export function textOf(node) {
  if (node.nodeType === 3) return node.nodeValue
  return node.childNodes.map(textOf).join('')
}

// walk visits every element, which is how a test inspects the attributes a
// screen reader reads rather than the visible text.
export function walk(node, visit) {
  if (node.nodeType === 1) visit(node)
  for (const child of node.childNodes || []) walk(child, visit)
}