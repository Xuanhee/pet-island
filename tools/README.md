# Loading the game under Node

The panels live in modules that import their own stylesheet (`import './home.css'`),
because Vite treats a CSS import as a side effect and Node does not know the
extension. Every UI module is therefore unloadable from a plain `node` process,
which is why the copy audit needs a loader.

```sh
node --import ./tools/css-hook.mjs tools/collect-copy.mjs
```

`css-hook.mjs` registers a resolve hook that answers every `.css` specifier with
an empty module. Only stylesheets are intercepted: everything else is resolved
by Node as usual, so a genuine missing import still fails loudly.
