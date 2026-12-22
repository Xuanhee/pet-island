import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'

// The portable build is a single file someone double-clicks, so every spoken
// line has to travel inside it: a relative mp3 URL resolves against the page
// and turns into a 404 the moment the game is opened from file://. The hosted
// build is the opposite case — it is served over HTTP, where separate mp3 files
// stay cached across visits and keep the HTML small. Same source, two answers,
// which is why the inline threshold is set per mode rather than globally.
//
// The two outputs must never share a folder. `dist` is what Cloudflare uploads,
// and Workers rejects any single asset over 25 MiB — a portable build landing
// there fails the deploy with "Asset too large" at 45 MB. Keeping the single
// file in `release` means `npm run build` can never poison the deploy.
const PORTABLE_INLINE=6_000_000

export default defineConfig(({mode})=>({
  base:'./',
  build:{
    outDir:mode==='server'?'dist':'release',
    // Both modes clear their output first: a hosted build that reused an older
    // folder kept stale recordings from a previous voice, so play/assets held
    // twice as many mp3 files as the game references and the deploy grew for no
    // reason. Vite's own empty is used rather than deleting the folder here,
    // because outDir sits inside the project and an external rm is easy to
    // mis-aim.
    emptyOutDir:true,
    copyPublicDir:false,modulePreload:false,target:'es2020',
    assetsInlineLimit:mode==='server'?0:PORTABLE_INLINE
  },
  plugins:[{
    name:'portable-island',
    enforce:'post',
    apply:'build',
    generateBundle:{
      order:'post',
      handler(_options,bundle){
        const page=bundle['index.html']
        const js=Object.values(bundle).find(e=>e.type==='chunk'&&e.isEntry)
        const css=Object.values(bundle).find(e=>e.fileName.endsWith('.css'))
        if(!page||!js||!css||js.imports.length)throw new Error('Expected one HTML, script and stylesheet')
        const icon='data:image/svg+xml;base64,'+readFileSync('public/paw.svg').toString('base64')
        const copyright=readFileSync('LICENSE','utf8')+'\n'+readFileSync('THIRD_PARTY_NOTICES','utf8')
        const code=js.code.replace(/<\/script/gi,'<\\/script')
        // The hosted game uses real, relative icon URLs, including on iPad.
        // Keep the portable build self-contained even when opened via file://.
        let source=page.source
        if(mode==='server'){
          for(const fileName of ['paw-48.png','paw-192.png','paw-512.png','apple-touch-icon.png','site.webmanifest']){
            this.emitFile({type:'asset',fileName,source:readFileSync('public/'+fileName)})
          }
        }else{
          source=source.replace(/<link rel="manifest"[^>]*>/,'')
          for(const fileName of ['paw-48.png','paw-192.png','apple-touch-icon.png']){
            source=source.replace('./'+fileName,'data:image/png;base64,'+readFileSync('public/'+fileName).toString('base64'))
          }
        }
        const html=source
          .replaceAll('./paw.svg',icon)
          .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css.source+'</style>')
          .replace(/<script type="module"[^>]+><\/script>/,()=>'<script type="module">\n/*! '+copyright+' */\n'+code+'\n</script>')
        if(html.includes(js.fileName)||html.includes(css.fileName)||!html.includes(copyright))throw new Error('Failed to inline game assets')
        // Vite writes a recording's URL as new URL("name.mp3", import.meta.url),
        // which is correct only while the script sits next to the file. Once the
        // script is inlined into the page, import.meta.url is the page, and the
        // hosted build looks for play/name.mp3 instead of play/assets/name.mp3.
        // Repointing the URLs at assets/ is what makes the hosted build speak.
        const hosted=mode==='server'
          ?html.replace(/new URL\("([^"/]+\.mp3)",import\.meta\.url\)/g,'new URL("assets/$1",import.meta.url)')
          :html
        // A stray mp3 next to the HTML is the failure this build exists to
        // prevent: the page would open fine, look fine, and stay silent. Fail
        // the build instead of shipping a game whose narrator has no voice.
        const looseAudio=Object.keys(bundle).filter(fileName=>/\.(mp3|wav|m4a)$/i.test(fileName))
        if(!hosted.includes(copyright))throw new Error('Failed to inline game assets')
        if(mode!=='server'&&(looseAudio.length||/new URL\("[^"]*\.mp3"/.test(code))){
          throw new Error('Portable build left audio outside the HTML: '+looseAudio.slice(0,3).join(', '))
        }
        page.source=hosted
        delete bundle[js.fileName]
        delete bundle[css.fileName]
      }
    }
  }]
}))

