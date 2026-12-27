import json,sqlite3,sys,re,pathlib
base=pathlib.Path(sys.argv[1])
db=sqlite3.connect(f'file:{base}/jamdict_cn_deduplicated.db?mode=ro',uri=True)
def read(t):return json.loads((base/f'{t}{lv}.json').read_text())
book={}
for lv in [5,4,3,2]:
 vs=[];ks=[];gs=[]; missing=[]
 for w in read('vocab'):
  result=db.execute("SELECT text FROM Sense s CROSS JOIN SenseGloss g INDEXED BY SenseGloss_sid ON s.ID=g.sid WHERE s.idseq=? AND g.lang='chn' ORDER BY s.ID LIMIT 2",(w.get('jmdict_id'),)).fetchall()
  zh='、'.join(x[0] for x in result)
  if not zh:
   missing.append(w['word'])
   zh=dict(zip("規則 けれど 否 音 管 故郷 ダイヤ 夕べ 挙げる 揚げる 一段と いっていらっしゃい インキ おげんきで おまちください ごぞんじですか 発つ 務める 退ける 治す 為す".split(),"规则 不过 不 音、声音 管子 故乡 时刻表、钻石 昨晚、傍晚 举出、列举 举起、油炸 更加 路上小心 墨水 请保重 请稍候 您知道吗 出发 担任 移开 治愈 做、完成".split()))[w['word']]
  overrides={'足':'脚、腿','あまり':'（后接否定）不太、剩余','結構':'挺好、足够了','かける':'挂、打（电话）','部屋':'房间','行く':'去、前往','合う':'合适、吻合','空く':'空出来、有空','今度':'这次、下次','明ける':'天亮、结束（如梅雨季）','遭う':'遭遇（意外等）','下町':'低地老城区、平民街区','いけない':'不行、不可以','あびる':'淋、冲洗','頭':'头、头脑','アメリカ':'美国、美洲','明日':'明天','明き':'空闲、空缺','あきれる':'吃惊、无语','あいまい':'含糊、不明确','脂':'油脂、脂肪','開ける':'打开（门、包裹等）','開く':'打开、营业','あの':'那个','日本':'日本'}
  zh=overrides.get(w['word'],zh)
  vs.append([w['word'],w['reading'],zh or ' / '.join(w['meanings'][:2]),w.get('romaji','')])
 for k in read('kanji'):
  ks.append([k['character'],re.sub('[.-]','',(k['onyomi'] or k['kunyomi'] or [k['character']])[0]),k['strokes'],'、'.join(k.get('words',[])[:3])])
 tags=open('scripts/grammar.txt').read().splitlines()[5-lv].split()
 print(lv,len(tags),len(read('grammar')),len(missing),missing[:20])
 translations=open('scripts/translations.txt').read().strip().split('\n\n')[5-lv].replace('\n','|').split('|')
 assert len(translations)==len(tags)==len(read('grammar'))
 for i,g in enumerate(read('grammar')):
  ex=g['examples'][0]
  gs.append([re.sub('（[a-z /-]+）','',g['pattern']),tags[i] if i<len(tags) else '',ex['ja'],ex.get('furigana',ex['ja']),translations[i]])
 book['N'+str(lv)]=[vs,ks,gs]
json.dump(book,open('src/dictionary.json','w'),ensure_ascii=False,separators=(',',':'))
