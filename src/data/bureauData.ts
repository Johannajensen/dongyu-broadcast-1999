export type LiveChannelId = 'cam-01' | 'cam-02' | 'cam-03' | 'cam-04' | 'sig-00';
export type VaultTapeId = 'ch-04' | 'ch-09' | 'ch-17';

export interface LiveChannelMeta {
  id: LiveChannelId;
  channel: string;
  title: string;
  subtitle: string;
  location: string;
  signalType: '黑白低清闭路' | '强电磁干扰闭路' | '惨绿夜视闭路' | '地下专网闭路' | 'VHF 射频示波器';
}

export interface BureauNotice {
  id: string;
  docNumber: string;
  title: string;
  date: string;
  department: string;
  urgency: '常规通告' | '技术简报' | '内部备忘' | '紧急防范';
  summary: string;
  body: string[];
  clueHint?: string;
}

export interface CitizenMessage {
  id: string;
  citizen: string;
  district: string;
  date: string;
  question: string;
  reply: string;
}

export interface TapeRecord {
  id: VaultTapeId;
  code: string;
  channel: string;
  title: string;
  year: string;
  duration: string;
  status: '部分损毁' | '认知警戒';
  originStation: string;
  summary: string;
  redactedSecret: string;
  unlockKey: 'tracking' | 'weather' | 'sleep';
  unlockHint: string;
  logs: string[];
}

export interface HiddenFrequency {
  freq: number;
  tolerance: number;
  callsign: string;
  title: string;
  audioBaseFreq: number;
  message: string;
  coordinates: string;
  secretCode?: string;
}

export const LIVE_CHANNELS: LiveChannelMeta[] = [
  {
    id: 'cam-01',
    channel: 'CAM-01',
    title: '后山盘山路 7 号入口',
    subtitle: 'OUTER PERIMETER · MOUNTAIN GATE',
    location: '东屿后山盘山路 7 号大院铁门',
    signalType: '黑白低清闭路',
  },
  {
    id: 'cam-02',
    channel: 'CAM-02',
    title: '7 号发射塔基座与配电箱',
    subtitle: 'TOWER BASE · HV TRANSFORMER',
    location: '7 号钢架主塔基座西北侧',
    signalType: '强电磁干扰闭路',
  },
  {
    id: 'cam-03',
    channel: 'CAM-03',
    title: '值班室 B 走廊（防盗门外）',
    subtitle: 'DUTY CORRIDOR · SECURITY DOOR',
    location: '观测楼二层值班室防盗门外走廊',
    signalType: '惨绿夜视闭路',
  },
  {
    id: 'cam-04',
    channel: 'CAM-04',
    title: '7 号塔地下防空洞机房',
    subtitle: 'SUB-LEVEL B2 · BUNKER RELAY',
    location: '7 号塔台地下 -18 米旧防空洞',
    signalType: '地下专网闭路',
  },
  {
    id: 'sig-00',
    channel: 'SIG-00',
    title: 'VHF / UHF 频谱监听仪',
    subtitle: '88.0–160.0 MHz SPECTRUM',
    location: '全向接收天线阵列终端',
    signalType: 'VHF 射频示波器',
  },
];

export const BUREAU_NOTICES: BureauNotice[] = [
  {
    id: 'notice-01',
    docNumber: '东广监字〔1999〕042号',
    title: '关于将 1991–1997 年三盘异常历史录像带移入「公开磁带案卷库」供复放核查的通告',
    date: '1999-11-04',
    department: '技术监督科',
    urgency: '常规通告',
    summary: '即日起，「信号监看台」仅保留台站实时闭路监控与频谱监测；1991–1997 年历史涉事 VHS 原带已全部移入「公开磁带案卷库」专用放像机内封存备查。',
    body: [
      '各业务科室及来访公众：',
      '为免实时监测信号与历史涉事档案混淆，我局已完成播控线路物理隔离：「信号监看台」仅接入盘山路入口（CAM-01）、塔基配电区（CAM-02）、值班楼 B 走廊（CAM-03）闭路矩阵及频谱仪（SIG-00）。',
      '此前收缴封存的 1994 年《金匠精钢》（CH-04）、1997 年《多普勒气象》（CH-09）及 1991 年《神经认知校准带》（CH-17）三盘磁带原件，现统一归档于「公开磁带案卷库」，凭档案室台式放像机调阅。',
      '注：各涉密档案原带严禁私自复刻或使用民用外线回拨带内未知号码。',
    ],
  },
  {
    id: 'notice-02',
    docNumber: '东广技字〔1999〕118号',
    title: '7 号转播塔防雷检修暨电磁相位偏移工程测算简报',
    date: '1999-11-09',
    department: '无线电监测处',
    urgency: '技术简报',
    summary: '巡检小组在 7 号塔台基座及高压配电区录得强工频电磁谐波，导致部分老旧显像管及闭路影像发生水平行撕裂。',
    body: [
      '局办公室、工程运维科：',
      '本周夜间巡检实测表明，7 号塔基座高压配电箱周边持续存在异常谐波辐射（中心频率约 134.40 MHz），直接造成 CAM-02 闭路信道及部分低矫顽力 VHS 磁带（CH-04 等）出现水平同步偏移与暗部雪花遮蔽。',
      '1. 经维护组测试，操作 VM1490 监视器面板「循迹 TRACKING」旋钮至 +7.5 至 +8.0 档位进行反相相位补偿（或配合 PAUSE 静帧定格），可消除行撕裂并还原强干扰遮蔽下的墙体及画面暗部铭文；',
      '2. 值守监测组同期在未分配频段 134.40 MHz 录得规律四位脉冲点划，并于 144.40 MHz 测得疑似地下馈线遥测信号；相关频段样本已交译电组核查。',
    ],
  },
  {
    id: 'notice-03',
    docNumber: '东广办字〔1999〕019号',
    title: '1999 年 11 月值班排班表暨内部办公网管理规程',
    date: '1999-11-11',
    department: '局办公室',
    urgency: '内部备忘',
    summary: '核定本周夜班值守工程师工号编制，重申突发停电与内部办公网动态校验码管理制度。',
    body: [
      '白班值守（08:00–20:00）：陈海生（工号 0308），负责档案磁带库清点及日常台账归档。',
      '夜班值守（20:00–08:00）：林致远（工号 0714），负责后山 7 号塔遥测设备、外围闭路监视及夜间电传收发。',
      '安全规程：若值班时段闻及防盗门外异常叩击或门锁机械异响，值守人员须立即闭合磁力防盗门栓并切断走廊照明回路，严禁擅自开启防盗门或回应未知呼唤。',
      '内网鉴权说明：夜间内部 OA 终端凭当日夜班工程师工号接入，动态校验口令每班以主站夜间脉冲校时信号实发为准。',
    ],
  },
  {
    id: 'notice-04',
    docNumber: '东民防联〔1999〕007号',
    title: '夜间大雾气象观测及历史气象原带损毁说明',
    date: '1999-11-12',
    department: '民防应急广播科',
    urgency: '紧急防范',
    summary: '通报近期后山区域夜间异常大雾观测规程，以及 1997 年 CH-09 封存气象磁带的物理损毁状态记录。',
    body: [
      '各观测站及档案管理组：',
      '一、近日凌晨后山大雾常伴随局部红外传感器误触发及云台伺服锁死现象，若外围监控角度发生异常偏斜，请保持原地观察并检查值班楼外通道监控状态；',
      '二、档案馆藏 1997 年 CH-09《晚间气象》磁带在 00:01:14 时码处存有物理折痕，该损毁帧疑似叠录旧防空洞工程线图并伴随高色度串扰；此外档案室台式放像机旁保留民防抗干扰增益锁定开关一枚，供阻断非法插播信号之用。',
    ],
  },
];

export const CITIZEN_MAILBOX: CitizenMessage[] = [
  {
    id: 'msg-1',
    citizen: '王女士（渔港新村 3 栋）',
    district: '港湾片区',
    date: '1999-11-06',
    question: '我家的老熊猫电视机明明拔了插头，昨晚凌晨两点四十四分却自己亮了，在放那个蓝底的菜刀广告，价格写着“你的钥匙”，电话也变成了“别回头”，这正常吗？',
    reply: '【局技术科回复】您好，该广告录像带（CH-04）早已封存至我局案卷库，拔掉插头后如仍自行亮起属强电磁感应现象，切勿尝试拨打屏幕电话。',
  },
  {
    id: 'msg-2',
    citizen: '匿名收音机爱好者',
    district: '东屿中学旁',
    date: '1999-11-10',
    question: '我用德生收音机在 108.44 MHz 附近居然听到了机械女声在冷冰冰地报“0…7…1…4…门外有人…”，随后是一声心电图拉平的长鸣！你们无线电局不管管吗？',
    reply: '【无线电监测处回复】感谢提供线索。108.44 MHz 属非民用隔离窄带，请切勿模仿或回应任何来自广播里的点名，并尽快将收音机电池取出。',
  },
];

export const ARCHIVE_TAPES: TapeRecord[] = [
  {
    id: 'ch-04',
    code: 'TAPE #01-A',
    channel: 'CH-04',
    title: '午夜厨具直销·《金匠牌精钢九件套》',
    year: '1994-11-04',
    duration: '04:22',
    status: '部分损毁',
    originStation: '东屿有线四台 / 凌晨 03:00 垫播带',
    summary: '原为常规厨刀电视购物录像带，播至第 12 秒后画面整体转暗红，客服电话被篡改为 1800-0244。',
    redactedSecret: '已复核：磁带相位校准显影出未注册内线 1800-0244 与电文偏移标记 SHIFT = +3；试拨确认听筒回声源自 7 号塔台地下防空洞。',
    unlockKey: 'tracking',
    unlockHint: '涉密附注已依规涂黑。需完成该原带异帧复测或内线回拨核查后解封。',
    logs: [
      '00:00 - 正常电视购物片头，主推金匠高碳钢三件套。',
      '00:08 - 屏幕下方出现「加赠五把」字样，环境光线开始反常变暗。',
      '00:13 - 画面转暗红，订购热线篡改为 1800-0244-别回头。',
      '00:18 - 录得 18Hz 次声波呼吸声，磁带被城南有线站强制退带封存。',
    ],
  },
  {
    id: 'ch-09',
    code: 'TAPE #02-B',
    channel: 'CH-09',
    title: '东屿县晚间气象与多普勒天象预报',
    year: '1997-03-12',
    duration: '06:14',
    status: '部分损毁',
    originStation: '东屿气象台 7 号发射机',
    summary: '例行气象云图播报期间，多普勒雷达在「7 号塔·后山」坐标持续锁定暗红瞳孔状静止回波，随后触发民防警报并遭劫持。',
    redactedSecret: '已复核：于 00:01:14 物理折痕帧提取出地下防空洞红线测绘图（134.40 / 144.40 MHz · SHIFT = +3）。',
    unlockKey: 'weather',
    unlockHint: '涉密附注已依规涂黑。需隔离异常插入信号或提取 00:01:14 折痕帧图纸后解封。',
    logs: [
      '00:00 - 东屿县轮廓与等压线正常显示，偏北风 3 级。',
      '00:01:14 - 磁带局部物理损毁撕裂，底层藏有红线测绘图纸。',
      '02:46 - 触发民防警报：“明日日出时间：[已取消]，切勿抬头观测天象”。',
      '02:48 - 外来信号劫持频道并诱骗居民走出户外。',
    ],
  },
  {
    id: 'ch-17',
    code: 'TAPE #03-C',
    channel: 'CH-17',
    title: '第七神经康复中心·认知与面孔校准带',
    year: '1991-08-22',
    duration: '05:48',
    status: '认知警戒',
    originStation: '原港湾第七神经研究所地下档案室',
    summary: '早期临床面孔认知校准带。受试者编号 SUBJECT #0714（林致远）照片在第二轮起出现轻微液化畸变，第三轮双目彻底化为黑噪空洞。',
    redactedSecret: '已复核：校准带第 3 轮引发全频段次声压迫与 VU 表红区过载，证实 SUBJECT #0714 与夜班值守林致远档案关联。',
    unlockKey: 'sleep',
    unlockHint: '涉密附注已依规涂黑。需完成 CH-17 全程认知校准复核后解封。',
    logs: [
      '第 1 轮 - 呈现 SUBJECT #0714 常规黑白证件照。',
      '第 2 轮 - 面部五官出现轻微非解剖学拉伸与僵硬上扬。',
      '第 3 轮 - 1 秒黑屏咔哒声后双目沦为纯黑噪点，VU 表无声打满红区。',
    ],
  },
];

export const HIDDEN_FREQUENCIES: HiddenFrequency[] = [
  {
    freq: 108.44,
    tolerance: 0.35,
    callsign: 'ECG-1084',
    title: '未知心电调制载波',
    audioBaseFreq: 310,
    message: '“0……7……1……4……门外有人……不要看猫眼……”',
    coordinates: 'AZIMUTH 142° // BIOMETRIC ANOMALY · FLATLINE',
  },
  {
    freq: 134.4,
    tolerance: 0.35,
    callsign: 'DY-BEACON-4',
    title: '未注册四位脉冲突发载波',
    audioBaseFreq: 523.25,
    message: '····—  /  ····—  /  ————·  /  ···——',
    coordinates: 'AZIMUTH 007° // UNREGISTERED 4-DIGIT SYNC PULSE',
    secretCode: 'PULSE LOCK',
  },
  {
    freq: 144.4,
    tolerance: 0.35,
    callsign: 'TOWER-07-ECG',
    title: '7 号塔地下 B2 遥测信标',
    audioBaseFreq: 698.46,
    message: '“RELAY-07 B2 TX: ONLINE // 02:44 SYNC ACTIVE · DO NOT OPEN DOOR B”',
    coordinates: 'LAT 29.84° N · LON 121.92° E // SUB-LEVEL -18M',
  },
];
