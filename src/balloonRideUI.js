// The ticketing panel for the village's sightseeing balloon ride.
import {BALLOON_RIDE} from './balloonRide.js'
import {i, ib, button} from './views.js'

export function balloonRideView(s) {
  const coins = s && typeof s.coins === 'number' && Number.isFinite(s.coins) ? s.coins : 0
  const poor = coins < BALLOON_RIDE.price
  let html = '<section role="dialog" aria-modal="true" aria-label="热气球观光" class="panel ride-panel">' +
    '<header><h2>' + i('hotair') + '热气球观光</h2><div class="tools">' +
    ib('say','speak','读给我听','listen') + ib('exit','close','先不坐了','close') + '</div></header>' +
    '<div class="content">' +
    '<p class="ride-info">' + i('hotair') + '票价 <span class="price">' + i('coin') + BALLOON_RIDE.price + ' 金币</span> · 绕主村庄一圈 · 宠物在地面等你回来</p>'
  if (poor) html += '<p class="ride-poor">' + i('coin') + '金币不够啦，去答题赚金币吧！</p>'
  html += button('balloonRideGo', i('hotair') + '<span>起飞！绕岛一圈</span>', 'big gold', '起飞！绕岛一圈', poor)
  html += '</div></section>'
  const read = '热气球观光每次 ' + BALLOON_RIDE.price + ' 金币，坐着热气球绕主村庄一圈，再稳稳落回原地。' +
    (poor ? '现在金币不够，先去答题赚够 ' + BALLOON_RIDE.price + ' 枚再来吧。' : '想好就按起飞哦！')
  return {html, read}
}
