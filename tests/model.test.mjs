import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, move, paginate, parseResume, sample, readResumeJSON, serializeResume, section, maxJsonBytes, showSectionIcons, mergeHonors } from '../src/model.ts'

test('education tags keep their order and ignore duplicate and empty names', () => {
  const existing = ['CET-6']
  assert.deepEqual(mergeHonors(existing,' 优秀毕业生、 CET-6,\n一等奖学金，；'), ['CET-6','优秀毕业生','一等奖学金'])
  assert.deepEqual(existing,['CET-6'])
})

test('education accepts old and tagged entries, and rejects malformed tag data', () => {
  const draft = structuredClone(sample)
  const school = draft.sections.find(item => item.kind === 'education').entries[0]
  delete school.honors
  assert.deepEqual(parseResume(JSON.stringify(draft)),draft)
  for (const honors of [[],['CET-6','优秀毕业生']]) {
    school.honors = honors
    assert.deepEqual(readResumeJSON(serializeResume(draft)),draft)
  }
  for (const honors of [null, 'CET-6', [123], [' '], ['x','x'], ['x'.repeat(61)]]) {
    school.honors = honors
    assert.throws(() => readResumeJSON(serializeResume(draft)))
  }
  delete school.honors
  draft.sections.find(item => item.kind === 'work').entries[0].honors = ['CET-6']
  assert.throws(() => readResumeJSON(serializeResume(draft)))
})

test('existing drafts use template defaults and icon preferences round-trip', () => {
  const draft = parseResume(JSON.stringify(sample))
  const states = style => [0,1,2].map(template => showSectionIcons({...style,template}))
  assert.deepEqual(states(draft.style),[true,false,true])
  draft.style.sectionIcons = [false,true,true]
  assert.deepEqual(states(readResumeJSON(serializeResume(draft)).style),[false,true,true])
  for (const sectionIcons of [null, false, [], [true,'false',true]]) {
    assert.throws(() => readResumeJSON(JSON.stringify({...draft,style:{...draft.style,sectionIcons}})))
  }
})

test('versioned JSON preserves all fields and still accepts existing local drafts', () => {
  const draft = structuredClone(sample)
  draft.profile.extra.push({ label:'语言', value:'中文、英语' })
  draft.sections.reverse()
  draft.sections[0].hidden = true
  draft.sections.push(section('custom','证书','第一行\n第二行'))
  draft.style.template = 2
  const raw = serializeResume(draft)
  assert.equal(JSON.parse(raw).version,1)
  assert.deepEqual(readResumeJSON('\uFEFF' + raw),draft)
  assert.deepEqual(readResumeJSON(JSON.stringify(draft)),draft)
})

test('invalid imports cannot reach the editor', () => {
  const entry = sample.sections[1].entries[0]
  for (const input of [
    '{', 'null', '[]', ' '.repeat(maxJsonBytes + 1),
    JSON.stringify({ ...sample,version:2 }),
    JSON.stringify({ ...sample,profile:{ ...sample.profile,extra:[null] } }),
    JSON.stringify({ ...sample,profile:{ ...sample.profile,photo:'data:image/jpeg;base64,broken' } }),
    JSON.stringify({ ...sample,style:{ ...sample.style,color:['#000000'] } }),
    JSON.stringify({ ...sample,sections:[section('work','经历','',[{...entry,other:null}])] }),
    JSON.stringify({ ...sample,sections:[section('custom','简介','a\n'.repeat(2500))] }),
  ]) assert.throws(() => readResumeJSON(input))
})

test('sample and blank resumes can both be restored', () => {
  for (const draft of [sample, blank()]) assert.deepEqual(parseResume(JSON.stringify(draft)),draft)
})
test('invalid and external photo data are rejected', () => {
  for (const input of ['{', '{}', JSON.stringify({...sample,style:{...sample.style,margin:900}}),
    JSON.stringify({...sample,profile:{...sample.profile,photo:'https://example.org/a.png'}})]) {
    assert.throws(() => parseResume(input))
  }
})
test('moving an item leaves undo history intact', () => {
  const before = ['a','b','c']
  assert.deepEqual(move(before,0,2),['b','c','a'])
  assert.deepEqual(before,['a','b','c'])
})
test('pagination keeps titles with the next entry and its first bullet', () => {
  const rows = [70,10,10,20,60].map((height,i) => ({height,keepNext:i===1 || i===2}))
  assert.deepEqual(paginate(rows,100),[[0],[1,2,3,4]])
  assert.deepEqual(paginate([],100),[[]])
})
