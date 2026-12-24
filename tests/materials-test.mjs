import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,readdirSync } from 'node:fs'
import {createHash} from 'node:crypto'
import {metal} from '../docs/v21/photos-metal.mjs'
import {board} from '../docs/v21/photos-board.mjs'
import {plastic} from '../docs/v21/photos-plastic.mjs'
import {materials} from '../docs/v21/mill.mjs'
import {thumbnail} from '../docs/v21/samples.mjs'
const photos={...metal,...board,...plastic}
const refs=JSON.parse(readFileSync('tests/technical-records.json')).images
test('Each material opens its own local sample, caption and verification instructions',()=>{
 const keys=Object.values(materials).flatMap(([,m])=>Object.keys(m))
 assert.equal(keys.length,32)
 assert.deepEqual(Object.keys(photos).sort(),keys.sort())
 assert.equal(readdirSync('docs/v21/photos').length,keys.length)
 const checksums=new Set()
 for(const [key,{src,subject,look,verify}] of Object.entries(photos)){
  const file=src.split('/').at(-1)
  assert.equal(file.split('.')[0],key)
  assert.ok(thumbnail(key).includes(src)&&thumbnail(key).includes(subject))
  assert.ok(look&&verify&&subject)
  assert.doesNotMatch(look,/конструктор|гранул|труб[ыа]|ржавчин|плат[ае] на основе|дорожками/i)
  checksums.add(createHash('sha256').update(readFileSync('docs/'+src)).digest('hex'))
 }
 assert.equal(checksums.size,keys.length)
})
test('Visually similar materials keep independent source references and clear identifiers',()=>{
 for(const [key,re] of Object.entries({steel:/S50C/,alloy:/SKD11/,d16:/Д16т/i,alu:/7075/,wrought:/6061/,acrylic:/GS|lité/,extruded:/XT/,pc:/polycarbonate/i,abs:/ABS/,pom:/POM-C/,pa:/ПА.6/i,fr4:/fr4/i})){
  assert.match(refs[key].title,re,key)
 }
 assert.notEqual(refs.extruded.url,refs.acrylic.url)
 assert.notEqual(refs.d16.url,refs.wrought.url)
})
