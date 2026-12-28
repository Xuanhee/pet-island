import test from 'node:test'
import assert from 'node:assert/strict'
import {diveQuestion,diveWords,choiceCaption} from '../src/diveWords.js'

test('the diver cycles through 150 distinct single-word picture cards',()=>{
  assert.equal(diveWords.length,150)
  for(const key of ['word','zh','icon']){
    assert.equal(new Set(diveWords.map(item=>item[key])).size,150,key)
  }
  const segments=new Intl.Segmenter('zh',{granularity:'grapheme'})
  for(const [index,item] of diveWords.entries()){
    assert.match(item.word,/^[a-z]+$/)
    assert.match(item.zh,/^\p{Script=Han}+$/u)
    assert.equal([...segments.segment(item.icon)].length,1,item.word)
    assert.match(item.icon,/\p{Emoji}/u)
    assert.equal(diveQuestion(index,()=>0).word,item.word)
    assert.equal(diveQuestion(index+150,()=>0).word,item.word)
  }
  for(const index of [-1,1.5,Infinity,NaN,undefined]){
    assert.equal(diveQuestion(index,()=>0).word,diveWords[0].word)
  }
})

test('three distinct options always include exactly one answer in any slot',()=>{
  for(const [index,card] of diveWords.entries()){
    for(const value of [0,.2,.4,.55,.67,.92,.999999,1]){
      const {choices,...answer}=diveQuestion(index,()=>value)
      assert.deepEqual(answer,card)
      assert.equal(choices.length,3)
      assert.ok(choices.every(c=>diveWords.includes(c)))
      assert.equal(new Set(choices.map(c=>c.icon)).size,3)
      assert.equal(choices[Math.min(2,Math.floor(value*3))],card)
    }
  }
})

test('color and number questions only offer color and number pictures respectively',()=>{
  const colors=new Set('red blue yellow green orange purple brown white black'.split(' '))
  const numbers=new Set('one two three four five six seven eight nine ten'.split(' '))
  for(const [index,card] of diveWords.entries()){
    for(let k=0;k<20;k++){
      const {choices}=diveQuestion(index,()=>k/20)
      for(const group of [colors,numbers]){
        assert.ok(choices.every(c=>group.has(c.word)===group.has(card.word)),card.word)
      }
    }
  }
})

test('the answer sheet never prints the word being taught in English',()=>{
  // A round is "hear the English word, pick the picture". Under an English
  // island the caption would be the answer itself, so the picture has to stand
  // alone; under a Chinese island the caption is a meaning hint and stays.
  for(const card of diveWords){
    assert.equal(choiceCaption(card,'en'),'',card.word)
    assert.equal(choiceCaption(card,'zh-CN'),card.zh,card.word)
  }
})
