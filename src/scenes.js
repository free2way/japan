import { businessScenes, businessSentences } from './business.js'
// Each pair forms one turn. Vertical bars are the word boundaries for assembling a reply.
const dialogue = `咖啡店点单|店员|点一杯热咖啡，选择在店内喝
いらっしゃいませ。|irasshaimase|欢迎光临。
コーヒー|を|ください。|koohii o kudasai|请给我一杯咖啡。
ホットですか、アイスですか。|hotto desu ka, aisu desu ka|热的还是冰的？
ホット|で|お願いします。|hotto de onegaishimasu|我要热的，麻烦您了。
店内でお召し上がりですか。|tennai de omeshiagari desu ka|您在店内用餐吗？
はい、|店内|で。|hai, tennai de|是的，在店里。

车站购票|售票员|买一张去东京的单程票
どちらまでですか。|dochira made desu ka|您到哪里？
東京|まで|お願いします。|toukyou made onegaishimasu|请给我到东京的票。
何枚ですか。|nanmai desu ka|您要几张？
一枚|ください。|ichimai kudasai|请给我一张。
片道ですか、往復ですか。|katamichi desu ka, oufuku desu ka|单程还是往返？
片道|で|お願いします。|katamichi de onegaishimasu|麻烦给我单程票。

便利店购物|店员|买一个饭团，用现金结账
いらっしゃいませ。|irasshaimase|欢迎光临。
この|おにぎり|を|ください。|kono onigiri o kudasai|请给我这个饭团。
袋はご利用ですか。|fukuro wa goriyou desu ka|您需要袋子吗？
いいえ、|大丈夫|です。|iie, daijoubu desu|不用了，谢谢。
お支払いはどうしますか。|oshiharai wa dou shimasu ka|您怎么付款？
現金|で|お願いします。|genkin de onegaishimasu|我用现金，谢谢。

拉面店用餐|店员|一个人进店，点拉面和水
何名様ですか。|nanmei sama desu ka|请问几位？
一人|です。|hitori desu|一位。
ご注文はお決まりですか。|gochuumon wa okimari desu ka|您想好点什么了吗？
ラーメン|を|一つ|ください。|raamen o hitotsu kudasai|请给我一碗拉面。
お飲み物はいかがですか。|onomimono wa ikaga desu ka|要喝点什么吗？
お水|を|ください。|omizu o kudasai|请给我水。

旅馆入住|前台|以小林的名字入住一晚
いらっしゃいませ。|irasshaimase|欢迎光临。
予約|を|しています。|yoyaku o shiteimasu|我有预约。
お名前をお願いします。|onamae o onegaishimasu|请告诉我您的名字。
小林|です。|kobayashi desu|我姓小林。
一泊ですね。|ippaku desu ne|是住一晚吧？
はい、|そう|です。|hai, sou desu|是的，没错。

街头问路|路人|向路人询问车站方向
こんにちは。|konnichiwa|你好。
すみません、|駅|は|どこですか。|sumimasen, eki wa doko desu ka|请问车站在哪里？
この道をまっすぐ行ってください。|kono michi o massugu itte kudasai|请沿着这条路直走。
歩いて|何分|ですか。|aruite nanpun desu ka|走路要几分钟？
五分くらいです。|gofun kurai desu|大概五分钟。
ありがとう|ございます。|arigatou gozaimasu|非常感谢。`
export const dailyScenes = dialogue.split('\n\n').map((group, id) => {
  const [header, ...lines] = group.split('\n')
  const [name, role, goal] = header.split('|')
  const turns = lines.map((line) => {
    const parts = line.split('|'),
      zh = parts.pop(),
      ro = parts.pop()
    return { j: parts.join(''), parts, zh, ro }
  })
  return { name, role, goal, turns, id, img: '/scene' + id + '.webp' }
})
export const basics = `おはようございます。|ohayou gozaimasu|早上好。
こんばんは。|konbanwa|晚上好。
おやすみなさい。|oyasuminasai|晚安。
はじめまして。|hajimemashite|初次见面。
よろしくお願いします。|yoroshiku onegaishimasu|请多关照。
さようなら。|sayounara|再见。
また明日。|mata ashita|明天见。
すみません。|sumimasen|打扰了。
ごめんなさい。|gomennasai|对不起。
どういたしまして。|dou itashimashite|不客气。
わかりません。|wakarimasen|我不明白。
もう一度お願いします。|mou ichido onegaishimasu|请再说一次。
ゆっくり話してください。|yukkuri hanashite kudasai|请慢点说。
いただきます。|itadakimasu|我开动了。
ごちそうさまでした。|gochisousama deshita|多谢款待。
これは何ですか。|kore wa nan desu ka|这是什么？
いくらですか。|ikura desu ka|多少钱？`
  .split('\n')
  .map((line) => {
    const [j, ro, zh] = line.split('|')
    return { j, ro, zh }
  })
export const scenes = [...dailyScenes, ...businessScenes]
export const dailySentences = [
  ...new Map([...basics, ...dailyScenes.flatMap((s) => s.turns)].map((s) => [s.j, s])).values(),
]
export const sentences = [...dailySentences, ...businessSentences]
