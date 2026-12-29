import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {icon} from '../src/icons.js'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const html=read('index.html').toString()
const manifest=JSON.parse(read('public/site.webmanifest'))
const hosted=new URL('https://example.test/child/island/')

test('home screen labels and launch paths stay with this game in a subfolder',()=>{
  assert.equal(manifest.name,html.match(/<title>([^<]+)<\/title>/)[1])
  assert.ok(html.includes('name="apple-mobile-web-app-title" content="'+manifest.name+'"'))
  assert.ok(html.includes('rel="manifest" href="./site.webmanifest"'))
  assert.equal(new URL(manifest.start_url,hosted).href,hosted.href+'index.html')
  assert.equal(new URL(manifest.scope,hosted).href,hosted.href)
  assert.equal(manifest.display,'standalone')
})

test('touch and browser icons are local opaque PNGs of the advertised sizes',()=>{
  const apple=html.match(/<link rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)
  assert.ok(apple)
  const icons=[{src:apple[1],sizes:'180x180'},...manifest.icons]
  for(const size of ['48x48','192x192']){
    const link=html.match(new RegExp('rel="icon" type="image/png" sizes="'+size+'" href="([^"]+)"'))
    assert.ok(link)
    icons.push({src:link[1],sizes:size})
  }
  for(const size of ['192x192','512x512']){
    assert.ok(manifest.icons.some(i=>i.sizes===size && (!i.purpose||i.purpose==='any')))
  }
  assert.ok(manifest.icons.some(i=>i.sizes==='512x512'&&i.purpose==='maskable'))
  for(const {src,sizes} of icons){
    assert.match(src,/^\.\/[\w-]+\.png$/)
    const png=read('public/'+src)
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
    assert.equal(png[25],2)
  }
})



test('the achievement medal icon is a local gold medallion with short twin ribbons and a star heart', () => {
  const medal = icon('medal')
  // 已注册的 key：输出 class 为 i-medal，而不是未知 key 回退到 i-paw。
  assert.match(medal, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" aria-hidden="true" viewBox="0 0 100 100" class="icon i-medal" stroke-linejoin="round" stroke-linecap="round">/)
  assert.ok(!medal.includes('i-paw'))
  assert.notEqual(medal, icon('paw'))
  // 全部为内联 SVG / 渐变，没有外部图片或链接。
  assert.ok(!/<img\b|href=|xlink:href=/.test(medal))
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(medal))
  assert.ok(!/url\((?!['"]?#)/.test(medal), 'url() 只能引用本 SVG 内的渐变 id')
  for (const sample of ['medal', 'starwing', 'bank']) {
    const art = icon(sample)
    assert.match(art, /<svg /)
    assert.match(art, /class="icon i-/)
  }
  // 金质奖章（brass/gold/sunshine 渐变）+ 青绿绶带（jade）+ 中心星形（star 路径）。
  for (const color of ['brass', 'gold', 'sunshine', 'jade']) {
    assert.match(medal, new RegExp('linearGradient id="paw\\d+-' + color + '"'), '缺少渐变 ' + color)
  }
  assert.ok((medal.match(/<ellipse /g) || []).length >= 3, '奖章圆盘应为圆形（ellipse）')
  assert.ok((medal.match(/<path /g) || []).length >= 5, '绶带 + 星心 + 高光路径')
  assert.ok(medal.includes('M45 10 Q50 0 55 10 L66 31 L89 35 Q100 36 92 45 L75 62 L79 85 Q81 96 70 91 L50 81 L30 91 Q19 96 21 85 L25 62 L8 45 Q0 36 11 35 L34 31Z'), '星心应复用五角星路径')
  // both() 镜像出两条短绶带（同一路径出现两次）。
  const ribbon = 'M28 4 L47 10 L45 44 L35 37 L24 40 Z'
  assert.equal(medal.split(ribbon).length - 1, 2, '应有左右对称的两条短绶带')
  // 源码里确实是 artwork.medal，并保留原有 starwing/bank/owl 图标。
  const src = read('src/icons.js').toString()
  assert.match(src, /artwork\.medal\s*=/)
  assert.match(src, /artwork\.starwing\s*=/)
  assert.match(src, /artwork\.bank\s*=/)
  assert.match(src, /artwork\.owl\s*=/)
})
