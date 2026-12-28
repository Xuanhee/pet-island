import {seaMenu} from './diving.js'
export const diveLine={
  hello:'你好，我是潜水员戴夫！送你一套潜水装备，还有一瓶氧气。',
  ready:'穿好装备啦！想去潜水，还是跟我学英语？',
  more:'氧气瓶用完啦！答对三个英语单词，就能再得一瓶。',
  go:'要用一瓶氧气，去浅海探险吗？',
  words:'听英语，选图片。答对三个单词，就能得到一瓶氧气。',
  try:'再听一遍，选一选。',
  tank:'答对啦！送你一瓶氧气！',
  sell:'选一只想卖给我的海洋生物吧！',
  sale:'要卖给戴夫吗？',
  sold:'成交啦！金币已经收好啦！',
  swim:'滑动看看四周，点身边的小鱼，就能撒网啦！',
  tug:'快点收网！',
  far:'游近一点，再点它！',
  missed:'溜走啦，再试一次吧！',
  low:'氧气快用完啦！',
  full:'装满五只啦！我们回岸上吧！',
  empty:'氧气用完了，已经安全上岸啦！',
  back:'要带着收获回岸上吗？',
  home:'上岸啦！收获都在食材篮里。',
  find:'白天去沙滩，找潜水员戴夫吧！',
  rest:'戴夫休息啦，白天再来吧！'
}
export const diveLines=[...Object.values(diveLine),...seaMenu.flatMap(a=>[a.name+'。',a.dishName+'。'])]
