import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { type LiveChannelId, type VaultTapeId } from '../data/bureauData';
import { soundEngine } from '../utils/audioEngine';

export type PortalTab = 'home' | 'monitor' | 'cipher' | 'vault' | 'safety' | 'staff';

export interface SystemAlertModal {
  id: string;
  title: string;
  message: string;
  confirmLabel: string;
  altLabel: string;
}

export interface TeletypeEntry {
  id: string;
  time: string;
  sender: string;
  text: string;
  urgent?: boolean;
}

export interface DiscoveriesState {
  unlockedTrackingSecret: boolean;
  dialedNormalPhone: boolean;
  dialedSecretPhone: boolean;
  resistedWeatherHijack: boolean;
  sleepFacesFlagged: number;
  sleepTestDone: boolean;
  cam02Deciphered: boolean;
  cam01Observations: number;
  tunedFreqs: number[];
  morseDecoded: boolean;
  telexDecrypted: boolean;
  photoDeveloped: boolean;
  oaUnlocked: boolean;
  towerShutdown: boolean;
  assessmentType: 'clear' | 'mild' | 'resonant' | null;
  tabLookAwayCount: number;
  discoveredSealSecret: boolean;
  syncProgress: number;
  doorThreatStage: 0 | 1 | 2 | 3;
  doorLocked: boolean;
  hallLightsOff: boolean;
  blackoutMode: boolean;
  badEnding: boolean;
}

const DEFAULT_DISCOVERIES: DiscoveriesState = {
  unlockedTrackingSecret: false,
  dialedNormalPhone: false,
  dialedSecretPhone: false,
  resistedWeatherHijack: false,
  sleepFacesFlagged: 0,
  sleepTestDone: false,
  cam02Deciphered: false,
  cam01Observations: 1,
  tunedFreqs: [],
  morseDecoded: false,
  telexDecrypted: false,
  photoDeveloped: false,
  oaUnlocked: false,
  towerShutdown: false,
  assessmentType: null,
  tabLookAwayCount: 0,
  discoveredSealSecret: false,
  syncProgress: 28,
  doorThreatStage: 0,
  doorLocked: false,
  hallLightsOff: false,
  blackoutMode: false,
  badEnding: false,
};

const STORAGE_KEY = 'dy07_bureau_state_v3';
const DIALUP_SESSION_KEY = 'dy07_dialed_v1';

interface BureauContextValue {
  dialedIn: boolean;
  completeDialup: () => void;
  homeStage: 0 | 1 | 2;
  activeTab: PortalTab;
  setActiveTab: (tab: PortalTab) => void;
  isAudioEnabled: boolean;
  toggleAudio: () => void;
  currentChannel: LiveChannelId;
  setCurrentChannel: (ch: LiveChannelId) => void;
  jumpToMonitor: (ch: LiveChannelId) => void;
  currentVaultTape: VaultTapeId;
  setCurrentVaultTape: (tape: VaultTapeId) => void;
  jumpToVaultTape: (tape: VaultTapeId) => void;
  discoveries: DiscoveriesState;
  contaminationLevel: 0 | 1 | 2 | 3;
  markDiscovery: <K extends keyof DiscoveriesState>(key: K, value: DiscoveriesState[K]) => void;
  addTunedFreq: (freq: number) => void;
  toggleTowerShutdown: () => void;
  resetAllProgress: () => void;
  visitorCount: number;
  activeAlert: SystemAlertModal | null;
  triggerSystemAlert: (alert: Omit<SystemAlertModal, 'id'>) => void;
  dismissSystemAlert: () => void;
  subliminalFlashText: string | null;
  triggerSubliminalFlash: (text: string, heavy?: boolean) => void;
  awayNotice: string | null;
  teletypeFeed: TeletypeEntry[];
  pushTeletype: (entry: Omit<TeletypeEntry, 'id'>) => void;
  peepholeOpen: boolean;
  setPeepholeOpen: (open: boolean) => void;
  secureDoorAndLights: (action: 'lock' | 'lights') => void;
  triggerBreachEnding: () => void;
  rewindFromBadEnding: () => void;
}

const INITIAL_TELETYPE: TeletypeEntry[] = [
  {
    id: 'tt-calm',
    time: '02:39:40',
    sender: '台站例行巡检',
    text: '东屿县有线电视干线及防雷监控驻波比 1.08 正常。夜班值守员林致远（0714）在岗。',
    urgent: false,
  },
];

const BureauContext = createContext<BureauContextValue | null>(null);

function loadDialedState(): boolean {
  try {
    return sessionStorage.getItem(DIALUP_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function loadPersistedDiscoveries(): DiscoveriesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DISCOVERIES;
    return { ...DEFAULT_DISCOVERIES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DISCOVERIES;
  }
}

export const BureauProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialedIn, setDialedIn] = useState<boolean>(loadDialedState);
  const [homeSeconds, setHomeSeconds] = useState(0);
  const [activeTab, setActiveTabState] = useState<PortalTab>('home');
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [currentChannel, setCurrentChannelState] = useState<LiveChannelId>('cam-01');
  const [currentVaultTape, setCurrentVaultTape] = useState<VaultTapeId>('ch-04');
  const [visitorCount, setVisitorCount] = useState(4193);
  const [discoveries, setDiscoveries] = useState<DiscoveriesState>(loadPersistedDiscoveries);
  const [activeAlert, setActiveAlert] = useState<SystemAlertModal | null>(null);
  const [subliminalFlashText, setSubliminalFlashText] = useState<string | null>(null);
  const [awayNotice, setAwayNotice] = useState<string | null>(null);
  const [teletypeFeed, setTeletypeFeed] = useState<TeletypeEntry[]>(INITIAL_TELETYPE);
  const [peepholeOpen, setPeepholeOpen] = useState(false);

  const completeDialup = useCallback(() => {
    try {
      sessionStorage.setItem(DIALUP_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setDialedIn(true);
    setHomeSeconds(0);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(discoveries));
    } catch {
      // ignore
    }
    soundEngine.setTowerShutdown(discoveries.towerShutdown);
  }, [discoveries]);

  useEffect(() => {
    console.log(
      '%c[DY-07 TELEMETRY]%c 134.40 MHz carrier phase anomaly logged. Session active.',
      'background:#1e293b;color:#38ff7a;padding:2px 6px;font-weight:bold;',
      'color:#94a3b8;'
    );
  }, []);

  // Slow-burn "boiling frog" progression clock after 56K connection establishes
  useEffect(() => {
    if (!dialedIn || discoveries.towerShutdown || discoveries.badEnding) return;
    const timer = window.setInterval(() => {
      setHomeSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [dialedIn, discoveries.towerShutdown, discoveries.badEnding]);

  useEffect(() => {
    if (discoveries.towerShutdown || discoveries.badEnding) return;
    const timer = window.setInterval(() => {
      setDiscoveries((prev) => {
        if (prev.towerShutdown || prev.badEnding) return prev;
        return { ...prev, syncProgress: Math.min(99, prev.syncProgress + 1) };
      });
    }, 11000);
    return () => clearInterval(timer);
  }, [discoveries.towerShutdown, discoveries.badEnding]);

  const pushTeletype = useCallback((entry: Omit<TeletypeEntry, 'id'>) => {
    soundEngine.playTeletypeBeep();
    setTeletypeFeed((prev) => {
      if (prev.some((e) => e.text === entry.text)) return prev;
      return [{ ...entry, id: `${Date.now()}-${Math.random()}` }, ...prev].slice(0, 8);
    });
  }, []);

  const anomalyScore =
    (discoveries.unlockedTrackingSecret ? 1 : 0) +
    (discoveries.cam02Deciphered ? 1 : 0) +
    (discoveries.dialedSecretPhone ? 1 : 0) +
    (discoveries.resistedWeatherHijack ? 1 : 0) +
    (discoveries.sleepTestDone ? 1 : 0) +
    (discoveries.tunedFreqs.length > 0 ? 1 : 0) +
    (discoveries.telexDecrypted ? 1 : 0);

  const contaminationLevel: 0 | 1 | 2 | 3 = discoveries.towerShutdown
    ? 0
    : anomalyScore >= 4
    ? 3
    : anomalyScore >= 2
    ? 2
    : anomalyScore >= 1
    ? 1
    : 0;

  // Stage 0 (0-11s): calm 1999 portal -> Stage 1 (12-21s): +1 visitor & faint teletype flicker -> Stage 2 (>=22s or anomalies): red escalation
  const homeStage: 0 | 1 | 2 = discoveries.towerShutdown
    ? 0
    : contaminationLevel >= 1 || discoveries.oaUnlocked || discoveries.morseDecoded || homeSeconds >= 22
    ? 2
    : homeSeconds >= 12 || activeTab !== 'home'
    ? 1
    : 0;

  useEffect(() => {
    if (!dialedIn || discoveries.towerShutdown) return;
    if (homeStage === 1) {
      pushTeletype({
        time: '02:44:02',
        sender: '内线 0714',
        text: '后山盘山路铁门那边像被风拍响了。我切去看看闭路，顺手盯一眼 2 号塔配电箱——屏幕雪花突然好重。',
        urgent: false,
      });
    } else if (homeStage === 2) {
      pushTeletype({
        time: '02:44:16',
        sender: '林致远（信号断续）',
        text: '7 号塔底下自己启动了！刚才铁门外面站了东西……如果走廊传出敲门声，千万别开值班室的门。',
        urgent: true,
      });
    }
  }, [homeStage, dialedIn, discoveries.towerShutdown, pushTeletype]);

  useEffect(() => {
    if (discoveries.towerShutdown) return;

    if (discoveries.tunedFreqs.includes(134.4) && !discoveries.morseDecoded) {
      pushTeletype({
        time: '02:42:19',
        sender: '内线电传 // 0714',
        text: '134.40 MHz 里那四组长短音听见了吗……那是今晚内网动态口令。快进来，走廊外面越来越近了。',
        urgent: true,
      });
    }

    if (discoveries.oaUnlocked && discoveries.doorThreatStage === 0) {
      soundEngine.playDoorKnock(3);
      setDiscoveries((prev) => ({
        ...prev,
        doorThreatStage: 2,
        blackoutMode: true,
        syncProgress: Math.max(prev.syncProgress, 64),
      }));
      pushTeletype({
        time: '02:43:45',
        sender: '紧急告警 // 门禁',
        text: '主电源跳闸！B 走廊声波通道过载，请立即锁死防盗门并切断走廊灯——别从门缝往外看。',
        urgent: true,
      });
    }

    if (discoveries.telexDecrypted) {
      pushTeletype({
        time: '02:44:02',
        sender: '译电校验回执',
        text: '核实林致远工牌于昨晚 23:10 即已脱离人类活动区。02:41 后的内线求救信号均自地下防空洞发出。',
        urgent: true,
      });
    }
  }, [
    discoveries.tunedFreqs,
    discoveries.morseDecoded,
    discoveries.oaUnlocked,
    discoveries.doorThreatStage,
    discoveries.telexDecrypted,
    discoveries.towerShutdown,
    pushTeletype,
  ]);

  // Subtle creeping visitor count escalation before dropping ominously to 244 at high contamination
  useEffect(() => {
    if (contaminationLevel >= 2) {
      setVisitorCount(244);
    } else if (homeStage >= 2 || contaminationLevel >= 1) {
      setVisitorCount(4196);
    } else if (homeStage === 1) {
      setVisitorCount(4194);
    } else {
      setVisitorCount(4193);
    }
  }, [contaminationLevel, homeStage]);

  useEffect(() => {
    let restoreTimer: number | null = null;
    const baseTitle = '东屿无线电监测与民防广播局 · 信号核查终端 (1999-11)';

    const handleVisibility = () => {
      if (discoveries.towerShutdown) {
        document.title = '东屿无线电监测局 — 7号塔已物理切断';
        return;
      }

      if (document.hidden && anomalyScore >= 1) {
        document.title = '你刚才切出去看什么了？ // DY-07';
      } else if (!document.hidden && anomalyScore >= 1) {
        setDiscoveries((prev) => ({
          ...prev,
          tabLookAwayCount: prev.tabLookAwayCount + 1,
        }));
        setAwayNotice('[系统记录] 02:44 刚才你移开了视线。CAM-01/CAM-03 画面里的影子向前挪了一步。');
        document.title = '欢迎回来，看看 CAM-03 — DY-07';
        restoreTimer = window.setTimeout(() => {
          document.title =
            contaminationLevel >= 3 ? '02:44 // 门把手在动 — DY-07' : baseTitle;
        }, 3200);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (restoreTimer) clearTimeout(restoreTimer);
    };
  }, [anomalyScore, discoveries.towerShutdown, contaminationLevel]);

  useEffect(() => {
    return soundEngine.subscribe((enabled) => setIsAudioEnabled(enabled));
  }, []);

  const setActiveTab = useCallback((tab: PortalTab) => {
    soundEngine.playClick(760);
    setActiveTabState(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleAudio = useCallback(() => {
    soundEngine.toggle();
  }, []);

  // Each time the user switches TO CAM-01, advance the I'm-on-Observation-Duty creeping counter!
  const setCurrentChannel = useCallback((ch: LiveChannelId) => {
    soundEngine.playStaticBurst(0.22);
    setCurrentChannelState(ch);
    if (ch === 'cam-01') {
      setDiscoveries((prev) => ({
        ...prev,
        cam01Observations: prev.cam01Observations + 1,
      }));
    }
  }, []);

  const jumpToMonitor = useCallback((ch: LiveChannelId) => {
    soundEngine.playStaticBurst(0.24);
    setCurrentChannelState(ch);
    if (ch === 'cam-01') {
      setDiscoveries((prev) => ({
        ...prev,
        cam01Observations: prev.cam01Observations + 1,
      }));
    }
    setActiveTabState('monitor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const jumpToVaultTape = useCallback((tape: VaultTapeId) => {
    soundEngine.playStaticBurst(0.22);
    setCurrentVaultTape(tape);
    setActiveTabState('vault');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const triggerSystemAlert = useCallback((alert: Omit<SystemAlertModal, 'id'>) => {
    soundEngine.playSystemAlertBeep();
    setActiveAlert({ ...alert, id: String(Date.now()) });
  }, []);

  const dismissSystemAlert = useCallback(() => {
    soundEngine.playClick(680);
    setActiveAlert(null);
  }, []);

  const triggerSubliminalFlash = useCallback((text: string, heavy = false) => {
    soundEngine.playHorrorStinger(heavy);
    setSubliminalFlashText(text);
    window.setTimeout(() => {
      setSubliminalFlashText(null);
    }, heavy ? 220 : 130);
  }, []);

  const markDiscovery = useCallback(<K extends keyof DiscoveriesState>(
    key: K,
    value: DiscoveriesState[K]
  ) => {
    setDiscoveries((prev) => {
      if (prev[key] === value) return prev;
      return { ...prev, [key]: value };
    });
  }, []);

  const addTunedFreq = useCallback((freq: number) => {
    setDiscoveries((prev) => {
      if (prev.tunedFreqs.includes(freq)) return prev;
      return { ...prev, tunedFreqs: [...prev.tunedFreqs, freq] };
    });
  }, []);

  const secureDoorAndLights = useCallback((action: 'lock' | 'lights') => {
    soundEngine.playClick(940);
    setDiscoveries((prev) => {
      const next = {
        ...prev,
        doorLocked: action === 'lock' ? true : prev.doorLocked,
        hallLightsOff: action === 'lights' ? true : prev.hallLightsOff,
      };
      if (next.doorLocked && next.hallLightsOff) {
        next.doorThreatStage = 1;
      }
      return next;
    });
  }, []);

  const triggerBreachEnding = useCallback(() => {
    soundEngine.playHorrorStinger(true);
    soundEngine.speakGhostPhrase('你为什么把门打开了。现在全县都能看见我们了。');
    setPeepholeOpen(false);
    setDiscoveries((prev) => ({
      ...prev,
      badEnding: true,
      syncProgress: 100,
    }));
  }, []);

  const rewindFromBadEnding = useCallback(() => {
    soundEngine.playStaticBurst(0.35);
    setDiscoveries((prev) => ({
      ...prev,
      badEnding: false,
      doorThreatStage: 2,
      syncProgress: Math.min(prev.syncProgress, 72),
    }));
  }, []);

  const toggleTowerShutdown = useCallback(() => {
    setDiscoveries((prev) => {
      const next = !prev.towerShutdown;
      soundEngine.setTowerShutdown(next);
      soundEngine.playPowerToggle(!next);
      if (next) {
        setAwayNotice(null);
        pushTeletype({
          time: '02:44:50',
          sender: '系统自检广播',
          text: '7 号发射塔地下发信机主电源已物理切断。盘山路与走廊监控里的所有异常人影已彻底消散。',
        });
      }
      return {
        ...prev,
        towerShutdown: next,
        blackoutMode: next ? false : prev.blackoutMode,
        doorThreatStage: next ? 0 : prev.doorThreatStage,
      };
    });
  }, [pushTeletype]);

  const resetAllProgress = useCallback(() => {
    soundEngine.playClick(520);
    setDiscoveries(DEFAULT_DISCOVERIES);
    setAwayNotice(null);
    setActiveAlert(null);
    setPeepholeOpen(false);
    setHomeSeconds(0);
    setTeletypeFeed(INITIAL_TELETYPE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setActiveTabState('home');
    setCurrentChannelState('cam-01');
  }, []);

  return (
    <BureauContext.Provider
      value={{
        dialedIn,
        completeDialup,
        homeStage,
        activeTab,
        setActiveTab,
        isAudioEnabled,
        toggleAudio,
        currentChannel,
        setCurrentChannel,
        jumpToMonitor,
        currentVaultTape,
        setCurrentVaultTape,
        jumpToVaultTape,
        discoveries,
        contaminationLevel,
        markDiscovery,
        addTunedFreq,
        toggleTowerShutdown,
        resetAllProgress,
        visitorCount,
        activeAlert,
        triggerSystemAlert,
        dismissSystemAlert,
        subliminalFlashText,
        triggerSubliminalFlash,
        awayNotice,
        teletypeFeed,
        pushTeletype,
        peepholeOpen,
        setPeepholeOpen,
        secureDoorAndLights,
        triggerBreachEnding,
        rewindFromBadEnding,
      }}
    >
      {children}
    </BureauContext.Provider>
  );
};

export function useBureau(): BureauContextValue {
  const ctx = useContext(BureauContext);
  if (!ctx) throw new Error('useBureau must be used inside BureauProvider');
  return ctx;
}
