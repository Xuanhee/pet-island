// Festival themes only change how the island looks and sounds. No DOM, no three, no clock.
export const THEMES=Object.freeze(['normal','christmas'])
export const themeNames=Object.freeze({normal:'正常',christmas:'圣诞'})
export function normalizeTheme(value){
  return typeof value==='string'&&THEMES.includes(value)?value:'normal'
}
export function isChristmas(theme){return normalizeTheme(theme)==='christmas'}
export function themeLabel(theme){return themeNames[normalizeTheme(theme)]}
export function snowAmount(theme){return isChristmas(theme)?1:0}

const backgrounds={island:0x57ccd9,home:0xf5c692,store:0xf5c692,library:0xb7d989,paper:0xffe4b2}
const presets={
  normal:{
    island:{
      day:{sun:{intensity:2.176,color:0xfff0d1},sky:{intensity:1.516,color:0xfffbf5,ground:0xffdfc3},rim:{intensity:.88},lamp:0},
      night:{sun:{intensity:0,color:0xfff0d1},sky:{intensity:.94,color:0x969dff,ground:0x7779b5},rim:{intensity:0},lamp:0}
    },
    home:{
      day:{sun:{intensity:2.176,color:0xfff0d1},sky:{intensity:1.516,color:0xfffbf5,ground:0xffdfc3},rim:{intensity:.88},lamp:0},
      night:{sun:{intensity:.58,color:0xb2ceff},sky:{intensity:.69,color:0x809dfc,ground:0xffdfc3},rim:{intensity:.88},lamp:6,background:0x454466}
    }
  },
  christmas:{
    island:{
      day:{sun:{intensity:2.176,color:0xfff3e2},sky:{intensity:1.516,color:0xf4f9ff,ground:0xe6eef8},rim:{intensity:.88},lamp:0},
      night:{sun:{intensity:0,color:0xfff0d1},sky:{intensity:.94,color:0x969dff,ground:0x7779b5},rim:{intensity:0},lamp:0}
    },
    home:{
      day:{sun:{intensity:2.176,color:0xfff4e4},sky:{intensity:1.516,color:0xf6fbff,ground:0xffdfc3},rim:{intensity:.88},lamp:0},
      night:{sun:{intensity:.58,color:0xb2ceff},sky:{intensity:.69,color:0x809dfc,ground:0xffdfc3},rim:{intensity:.88},lamp:7,background:0x3c3b5c}
    }
  }
}
export function lightPreset(theme,night,room='island'){
  const kind=Object.hasOwn(backgrounds,room)?room:'island'
  const inside=kind!=='island'
  // The shop, library and workshop always render their daytime look at night.
  const mode=(!inside||kind==='home')&&night?'night':'day'
  const p=presets[normalizeTheme(theme)][inside?'home':'island'][mode]
  return {
    sun:{intensity:p.sun.intensity,color:p.sun.color},
    sky:{intensity:p.sky.intensity,color:p.sky.color,ground:p.sky.ground},
    rim:{intensity:p.rim.intensity},
    lamp:p.lamp,
    background:p.background!==undefined?p.background:backgrounds[kind]
  }
}
