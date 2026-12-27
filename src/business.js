// Each exchange contains a prompt and an answer. Bars separate the learner's spoken chunks.
// IDs also identify saved completions and illustration files. Keep them stable.
export const businessScenes = [
  {
    id: 6,
    name: '项目晨会',
    role: '项目组长',
    goal: '汇报进度、说明计划，提出协助请求',
    exchanges: [
      [
        [
          '検索機能の進捗を教えてください。',
          'kensaku kinou no shinchoku o oshiete kudasai',
          '请说一下搜索功能的进度。',
        ],
        [
          '一覧画面の|実装が|完了しました。',
          'ichiran gamen no jissou ga kanryou shimashita',
          '列表页面已经开发完成。',
          '「〜が完了しました」用来报告已做完的具体工作。実装（じっそう）指把设计落实为代码。',
        ],
      ],
      [
        ['今日は何をする予定ですか。', 'kyou wa nani o suru yotei desu ka', '今天计划做什么？'],
        [
          '今日は|検索条件の|テストを|進めます。',
          'kyou wa kensaku jouken no tesuto o susumemasu',
          '今天我会继续测试搜索条件。',
          '「〜を進めます」表示推进某项工作。如果承诺今天做完，可以说「今日中に終わらせます」。',
        ],
      ],
      [
        [
          '何か困っていることはありますか。',
          'nanika komatte iru koto wa arimasu ka',
          '有没有遇到什么困难？',
        ],
        [
          'テスト用の|データを|共有して|いただけますか。',
          'tesuto you no deeta o kyouyuu shite itadakemasu ka',
          '能把测试用的数据共享给我吗？',
          '「〜していただけますか」能礼貌地提出具体请求。这里的「用」读作 よう，表示用途。',
        ],
      ],
    ],
  },
  {
    id: 7,
    name: '需求澄清会',
    role: '产品负责人',
    goal: '确认导出格式、筛选条件和数据范围',
    exchanges: [
      [
        [
          '検索結果をファイルに出力したいです。',
          'kensaku kekka o fairu ni shutsuryoku shitai desu',
          '希望能把搜索结果导出成文件。',
        ],
        [
          '出力形式は|CSVで|よろしいですか。',
          'shutsuryoku keishiki wa shiiesubui de yoroshii desu ka',
          '导出格式用 CSV 可以吗？',
          '「〜でよろしいですか」适合提出明确选项，请对方确认。CSV 在日语中读作 シーエスブイ。',
        ],
      ],
      [
        ['はい、CSVでお願いします。', 'hai, shiiesubui de onegaishimasu', '好的，请用 CSV。'],
        [
          '出力するのは|今のページに|表示されている分だけ|ですか。',
          'shutsuryoku suru no wa ima no peeji ni hyouji sarete iru bun dake desu ka',
          '只导出当前页显示的记录吗？',
          '「〜だけですか」用来厘清范围。分页列表的当前页和全部搜索结果，往往对应两种不同的需求。',
        ],
      ],
      [
        [
          'いいえ、次のページ以降も含めてください。',
          'iie, tsugi no peeji ikou mo fukumete kudasai',
          '不，下一页及之后的记录也请包含在内。',
        ],
        [
          'では、|検索条件に合う|全件を|出力します。',
          'dewa, kensaku jouken ni au zenken o shutsuryoku shimasu',
          '那就导出符合搜索条件的全部记录。',
          '「全件（ぜんけん）」是全部记录。加上「検索条件に合う」，就能说清是筛选后的全部结果。',
        ],
      ],
    ],
  },
  {
    id: 8,
    name: '接听客户电话',
    role: '客户公司的山田',
    goal: '自报身份、说明同事离席，约定回电',
    exchanges: [
      [
        ['青空商事の山田と申します。', 'aozora shouji no yamada to moushimasu', '我是青空商事的山田。'],
        [
          'いつも|お世話になっております。|開発部の|佐藤です。',
          'itsumo osewa ni natte orimasu. kaihatsubu no satou desu',
          '承蒙您一直以来的关照。我是开发部的佐藤。',
          '对已有业务往来的客户，先用「いつもお世話になっております」问候，再报部门和姓名。',
        ],
      ],
      [
        ['田中さんはいらっしゃいますか。', 'tanaka san wa irasshaimasu ka', '请问田中先生在吗？'],
        [
          '申し訳ございません。|田中は|ただいま|席を外しております。',
          'moushiwake gozaimasen. tanaka wa tadaima seki o hazushite orimasu',
          '很抱歉，田中现在不在座位上。',
          '对外提及本公司同事时，通常直接说「田中」，省去「さん」。「席を外す」表示暂时离席。',
        ],
      ],
      [
        [
          '戻られたら、お電話をいただけますか。',
          'modoraretara, odenwa o itadakemasu ka',
          '他回来后，能请他给我回个电话吗？',
        ],
        [
          '承知しました。|田中から|折り返し|お電話いたします。',
          'shouchi shimashita. tanaka kara orikaeshi odenwa itashimasu',
          '好的，田中会给您回电。',
          '「折り返し（おりかえし）」在电话中表示回电。「田中から」明确由谁联系客户。',
        ],
      ],
    ],
  },
  {
    id: 9,
    name: '代码评审',
    role: '同组开发工程师',
    goal: '解释提前返回，补测试并请求复审',
    exchanges: [
      [
        [
          'ここで処理を終了するのはなぜですか。',
          'koko de shori o shuuryou suru no wa naze desu ka',
          '为什么要在这里结束处理？',
        ],
        [
          'データが空のときに|エラーが出るのを|防ぐためです。',
          'deeta ga kara no toki ni eraa ga deru no o fusegu tame desu',
          '是为了避免数据为空时发生错误。',
          '用「〜を防ぐためです」说明设计目的。表示内容为空时，「空」读作 から。',
        ],
      ],
      [
        [
          'その場合のテストはありますか。',
          'sono baai no tesuto wa arimasu ka',
          '有覆盖这种情况的测试吗？',
        ],
        [
          'まだないので、|テストケースを|追加します。',
          'mada nai node, tesuto keesu o tsuika shimasu',
          '目前还没有，我会补上测试用例。',
          '「まだ〜ないので」说明当前缺口，接「追加します」给出下一步行动。',
        ],
      ],
      [
        ['追加したら、知らせてください。', 'tsuika shitara, shirasete kudasai', '补好后请告诉我。'],
        [
          '修正後に|もう一度|レビューを|お願いできますか。',
          'shuuseigo ni mou ichido rebyuu o onegai dekimasu ka',
          '改好后能请你再评审一次吗？',
          '「修正後（しゅうせいご）に」表示修改之后。「レビューをお願いできますか」是向同事请求评审的常用说法。',
        ],
      ],
    ],
  },
  {
    id: 10,
    name: '上线协调',
    role: '运维负责人',
    goal: '对齐发布时间、停机时长和回退条件',
    exchanges: [
      [
        [
          '今夜のリリースは何時からですか。',
          'konya no ririisu wa nanji kara desu ka',
          '今晚几点开始发布？',
        ],
        [
          '午後九時から|本番環境に|反映します。',
          'gogo kuji kara honban kankyou ni hanei shimasu',
          '晚上九点开始部署到生产环境。',
          '「本番環境（ほんばんかんきょう）」指生产环境。「反映する」在这里指把变更应用到该环境。',
        ],
      ],
      [
        ['サービスの停止は必要ですか。', 'saabisu no teishi wa hitsuyou desu ka', '需要暂停服务吗？'],
        [
          'はい、|十分ほど|停止する|予定です。',
          'hai, juppun hodo teishi suru yotei desu',
          '需要，预计暂停十分钟左右。',
          '这里的「十分」表示十分钟，读作 じゅっぷん。「ほど」表示大约，适合说明预计时长。',
        ],
      ],
      [
        [
          '動作確認で問題が見つかったらどうしますか。',
          'dousa kakunin de mondai ga mitsukattara dou shimasu ka',
          '如果上线验证时发现问题，怎么处理？',
        ],
        [
          'その場合は|すぐに|前のバージョンに|戻します。',
          'sono baai wa sugu ni mae no baajon ni modoshimasu',
          '那种情况下会立即回退到上一版本。',
          '「前のバージョンに戻す」是回退到上一版本。和技术团队沟通时也可以说「ロールバックする」。',
        ],
      ],
    ],
  },
  {
    id: 11,
    name: '故障通报',
    role: '客户支持负责人',
    goal: '说明影响范围，约定下次通报并确认恢复',
    exchanges: [
      [
        [
          'ログインできないという問い合わせが来ています。',
          'roguin dekinai to iu toiawase ga kite imasu',
          '我们收到了无法登录的反馈。',
        ],
        [
          '一部のユーザーに|影響が|出ています。',
          'ichibu no yuuzaa ni eikyou ga dete imasu',
          '目前有部分用户受到影响。',
          '「一部のユーザーに影響が出ています」只陈述已确认的影响范围，不推测故障原因。',
        ],
      ],
      [
        [
          '次の報告はいつになりますか。',
          'tsugi no houkoku wa itsu ni narimasu ka',
          '什么时候能再通报一次？',
        ],
        [
          '三十分後に|調査状況を|ご報告します。',
          'sanjuppun go ni chousa joukyou o gohoukoku shimasu',
          '三十分钟后我会汇报调查进展。',
          '「調査状況をご報告します」约定的是下次沟通时间，避免把它误解为恢复时间。',
        ],
      ],
      [
        ['現在の状況を教えてください。', 'genzai no joukyou o oshiete kudasai', '请说一下目前的情况。'],
        [
          '復旧後、|正常にログインできることを|確認しました。',
          'fukkyuu go, seijou ni roguin dekiru koto o kakunin shimashita',
          '服务恢复后，已确认可以正常登录。',
          '「〜ことを確認しました」用于报告验证结果。复旧（ふっきゅう）指恢复到正常状态。',
        ],
      ],
    ],
  },
].map(({ exchanges, ...scene }) => ({
  ...scene,
  img: '/scene' + scene.id + '.webp',
  turns: exchanges.flat().map(([text, ro, zh, tip]) => {
    const parts = text.split('|')
    return { parts, j: parts.join(''), ro, zh, tip, sceneName: scene.name }
  }),
}))
export const businessSentences = businessScenes.flatMap((scene) => scene.turns)
