// Each entry pairs a sound with a word that contains it. The third field is the input spelling.
const raw = `あ a あい ai 爱
い i いえ ie 家
う u うえ ue 上面
え e え e 画
お o あお ao 蓝色

か ka かお kao 脸
き ki き ki 树
く ku くうき kuuki 空气
け ke け ke 毛发
こ ko こえ koe 声音

さ sa あさ asa 早晨
し shi すし sushi 寿司
す su いす isu 椅子
せ se せかい sekai 世界
そ so そと soto 外面

た ta うた uta 歌
ち chi ちか chika 地下
つ tsu くつ kutsu 鞋
て te て te 手
と to とけい tokei 钟表

な na なつ natsu 夏天
に ni にく niku 肉
ぬ nu いぬ inu 狗
ね ne ねこ neko 猫
の no のり nori 海苔

は ha はな hana 花
ひ hi ひ hi 火
ふ fu ふね fune 船
へ he へた heta 不擅长
ほ ho ほし hoshi 星星

ま ma やま yama 山
み mi みみ mimi 耳朵
む mu むし mushi 虫子
め me め me 眼睛
も mo もも momo 桃子

や ya やさい yasai 蔬菜
ゆ yu ゆき yuki 雪
よ yo よる yoru 夜晚

ら ra そら sora 天空
り ri とり tori 鸟
る ru はる haru 春天
れ re これ kore 这个
ろ ro いろ iro 颜色

わ wa わたし watashi 我
を wo みずをのむ mizuonomu 喝水
ん n ほん hon 书

が ga かがみ kagami 镜子
ぎ gi かぎ kagi 钥匙
ぐ gu かぐ kagu 家具
げ ge げんき genki 精神好
ご go りんご ringo 苹果

ざ za ざっし zasshi 杂志
じ ji じかん jikan 时间
ず zu みず mizu 水
ぜ ze かぜ kaze 风
ぞ zo ぞう zou 大象

だ da くだもの kudamono 水果
ぢ ji はなぢ hanaji 鼻血
づ zu つづき tsuzuki 后续
で de でんわ denwa 电话
ど do まど mado 窗户

ば ba かばん kaban 包
び bi えび ebi 虾
ぶ bu ぶた buta 猪
べ be なべ nabe 锅
ぼ bo ぼうし boushi 帽子

ぱ pa ぱん pan 面包
ぴ pi えんぴつ enpitsu 铅笔
ぷ pu きっぷ kippu 车票
ぺ pe ぺん pen 笔
ぽ po さんぽ sanpo 散步

きゃ kya きゃく kyaku 客人
きゅ kyu きゅう kyuu 九
きょ kyo きょう kyou 今天

しゃ sha しゃしん shashin 照片
しゅ shu しゅみ shumi 爱好
しょ sho しょくじ shokuji 用餐

ちゃ cha おちゃ ocha 茶
ちゅ chu ちゅうい chuui 注意
ちょ cho ちょっと chotto 稍微

にゃ nya にゃんこ nyanko 小猫
にゅ nyu ぎゅうにゅう gyuunyuu 牛奶
にょ nyo にょきにょき nyokinyoki 嗖嗖长高

ひゃ hya ひゃく hyaku 一百
ひゅ hyu ひゅうひゅう hyuuhyuu 呼呼的风声
ひょ hyo ひょう hyou 豹

みゃ mya みゃく myaku 脉搏
みゅ myu みゅーじっく myuujikku 音乐
みょ myo みょうじ myouji 姓氏

りゃ rya りゃく ryaku 省略
りゅ ryu りゅう ryuu 龙
りょ ryo りょうり ryouri 料理

ぎゃ gya ぎゃく gyaku 相反
ぎゅ gyu ぎゅうにく gyuuniku 牛肉
ぎょ gyo きんぎょ kingyo 金鱼

じゃ ja じゃま jama 妨碍
じゅ ju じゅう juu 十
じょ jo じょうず jouzu 擅长

びゃ bya さんびゃく sanbyaku 三百
びゅ byu びゅうびゅう byuubyuu 狂风呼啸
びょ byo びょういん byouin 医院

ぴゃ pya ろっぴゃく roppyaku 六百
ぴゅ pyu ぴゅあ pyua 纯净
ぴょ pyo ぴょんぴょん pyonpyon 蹦蹦跳跳`

export const kata = (text) => text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96))
const native = { ぱん: 'パン', ぺん: 'ペン', みゅーじっく: 'ミュージック', ぴゅあ: 'ピュア' }
const loan = `アイス aisu 冰激凌
インク inku 墨水
ウール uuru 羊毛
エアコン eakon 空调
オイル oiru 油
カメラ kamera 相机
キウイ kiui 猕猴桃
クラス kurasu 班级
ケーキ keeki 蛋糕
コーヒー koohii 咖啡
サラダ sarada 沙拉
シャツ shatsu 衬衫
スープ suupu 汤
セーター seetaa 毛衣
ソファ sofa 沙发
タクシー takushii 出租车
チーズ chiizu 奶酪
ツアー tsuaa 旅行团
テーブル teeburu 桌子
トマト tomato 番茄
ナイフ naifu 小刀
テニス tenisu 网球
カヌー kanuu 独木舟
ネクタイ nekutai 领带
ノート nooto 笔记本
ハム hamu 火腿
ヒント hinto 提示
フルーツ furuutsu 水果
ヘルメット herumetto 头盔
ホテル hoteru 酒店
マスク masuku 口罩
ミルク miruku 牛奶
ゲーム geemu 游戏
メニュー menyuu 菜单
モデル moderu 模特
タイヤ taiya 轮胎
ユニフォーム yunifoomu 制服
ヨーグルト yooguruto 酸奶
ラジオ rajio 收音机
リスト risuto 清单
ルール ruuru 规则
レモン remon 柠檬
ロボット robotto 机器人
ワイン wain 葡萄酒`.split('\n')
const hints =
  `横竖像十字，下面绕个圈，张大嘴巴“啊”。|两笔像一双筷子，嘴角轻轻拉开，读“衣”。|上面一滴水，下面弯成杯。轻轻读“乌”，嘴唇别噘起。|上面一点，下面像折叠的画架。嘴微张，发短促的 e。|左边绕圈，右上一点。把嘴唇拢圆，发短短的 o。
右边一点，像给刀加了个把手。|两条横线穿过树枝，想想树这个词。|像张开的鸟嘴，短短地发 ku。|左边一竖，右边像把挂钩。|上下两笔，像盒子的盖和底。
上面一横，下面像半个笑脸。|像一根弯吸管，舌尖放松，接近“西”。|一横下绕个小圈，尾巴朝左。|两条竖线搭在一条横线上。|上面打折，下面向右弯。
左半像个十，右边两条短线。|像个反着的数字 5。|像一道小海浪，先发 ts，再轻轻带出 u。|像一只伸出去的手。|一点落在弯弯的碗里。
左边小十字，右边打个结。|一竖旁边放个二。|尾巴上有个小圈，像小狗的卷尾巴。|左边一竖，右边猫尾巴绕圈。|一笔画个歪圆，从里面转出来。
左边一竖，右边一横加圆圈。|像一个开口的大口袋。|中间弯钩，左右两点。双唇靠近轻吹气。|像小山的山尖。|比同排第一个多一横。
两条横线，下面打个小结。|像一只垂下来的耳朵。|一横一圈，右上有一点。|像交叉的两条带子，末尾没有小圈。|像竖弯钩穿过两条线。
像一把斜着撑开的小伞。|像一条向左游的小鱼。|下方绕圈，上方短横朝右。
上面一点，下面像数字 5。舌尖轻弹一下。|两笔一短一长，像两根羽毛。|像数字 3 的末尾绕个圈。|左边一竖，右边的尾巴甩出去。|和同排第三个比，尾巴少个圈。
左边一竖，右边鼓起一个气球。|常作宾语助词，写作 wo，通常和 o 同音。|像弯弯的小路，用鼻音轻轻收尾，单独占一拍。`
    .split('\n')
    .map((s) => s.split('|'))
const vowels = [
  '张开嘴，自然地发短音“啊”。',
  '嘴角向两边轻轻拉开，接近“衣”。',
  '双唇放松，不要噘嘴。',
  '嘴微张，舌头略向前。',
  '嘴唇收圆，短促发声。',
]
const firstKata = [
  '像箭头朝下指',
  '两笔像一个人向左靠',
  '像一间带屋顶的房子',
  '像汉字“工”',
  '像汉字“才”',
]
function hintFor(row, i, kat, ro, hi) {
  if (row >= 15) return '右下的小字和前面的音合成一拍，连起来读 ' + ro + '，中间不要停顿。'
  if (row >= 10)
    return row === 14
      ? '右上角的小圆圈，把 h 行变成 p 音。'
      : '右上角多了两点。轻触喉咙，读 ' + ro + ' 时感受声带振动。'
  if (!kat || hi === 'を') return hints[row][i]
  if (row === 0) return firstKata[i] + '。' + vowels[i]
  if (hi === 'ん') return '末笔从下往上挑。用鼻音收尾，单独占一拍。'
  return '对照平假名「' + hi + '」，字形变得更有棱角，读音一样。' + vowels['aiueo'.indexOf(ro.at(-1))]
}
export const rows = raw.split('\n\n').map((group) => group.split('\n').map((s) => s.split(' ')))
export const lessons = [false, true].flatMap((kat) => {
  let index = 0
  return rows.map((group, row) =>
    group.map(([hi, ro, w, r, z], i) => {
      const j = kat ? kata(hi) : hi
      const [word, roman, zh] = kat && loan[index] ? loan[index].split(' ') : [native[w] || w, r, z]
      index++
      return {
        j,
        ro,
        row,
        kat,
        hi,
        word: { j: word, ro: roman, zh },
        hint: hintFor(row, i, kat, ro, hi),
      }
    }),
  )
})
export const kana = lessons.flat()
export const words = [...new Map(kana.map((c) => [c.word.j, c.word])).values()]
export const getType = (row) => (row < 10 ? '清音' : row < 15 ? '浊音与半浊音' : '拗音')
export const getScript = (kat) => (kat ? '片假名' : '平假名')
export const rowName = (group) => group[0].j + (group[0].row === 9 ? ' 行与拨音' : ' 行')
export const soundKey = (c) => c.sound || { を: 'お', は: 'ハ', へ: 'ヘ' }[c.hi] || c.hi || c.j
