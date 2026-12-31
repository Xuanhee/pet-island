import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'

export default defineConfig(({mode})=>({
  base:'./',
  build:{
    outDir:mode==='server'?'play':'dist',
    emptyOutDir:mode!=='server',
    copyPublicDir:false,modulePreload:false,target:'es2020',assetsInlineLimit:0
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
        // Vite writes a recorded line as new URL("<file>", import.meta.url),
        // relative to the JS chunk in assets/. Once that chunk is inlined into
        // index.html, import.meta.url becomes the page itself and every clip
        // resolves to /<file> at the site root -- 404 for all of them, which is
        // silence. Point each URL at the folder the asset really lands in.
        const assetPrefix=fileName=>{
          const cut=fileName.lastIndexOf('/')
          return cut<0?'./':'./'+fileName.slice(0,cut+1)
        }
        let code=js.code
        for(const item of Object.values(bundle)){
          if(item.type!=='asset'||!item.fileName.endsWith('.mp3'))continue
          const base=item.fileName.slice(item.fileName.lastIndexOf('/')+1)
          code=code.replaceAll(`new URL("${base}",import.meta.url)`,`new URL("${assetPrefix(item.fileName)}${base}",import.meta.url)`)
        }
        if(/new URL\("(?!\.\/)[^"]+\.mp3"/.test(code))throw new Error('Failed to rebase inlined asset URLs')
        code=code.replace(/<\/script/gi,'<\\/script')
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
        page.source=html
        delete bundle[js.fileName]
        delete bundle[css.fileName]
      }
    }
  }]
}))

