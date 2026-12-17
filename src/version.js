import pkg from '../package.json' with {type:'json'}

// Save format and app releases have independent versions.
export const versionLabel = 'v'+pkg.version
