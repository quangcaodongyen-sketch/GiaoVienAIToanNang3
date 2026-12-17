import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Crown, 
  X, 
  Play, 
  Pause, 
  Square, 
  Volume2, 
  VolumeX, 
  Download, 
  Sparkles, 
  MessageCircle, 
  FileText, 
  CheckCircle2, 
  Send, 
  Zap, 
  Bell, 
  Clock, 
  Copy, 
  Check, 
  Laptop, 
  Rewind, 
  FastForward, 
  RefreshCw,
  Users,
  User,
  ShieldCheck,
  FolderArchive,
  ArrowRight
} from 'lucide-react';
import { ModalSafeFooter } from './ModalSafeFooter';
import { TrialRegisterModal } from './TrialRegisterModal';
import { BRAND, SMART_LISTENING_RESOURCES } from '../config/brand';
import { licenseService } from '../services/licenseService';
import { cloudSyncService } from '../services/cloudSyncService';
import {
  verifySmartListeningLicenseKey,
  saveSmartListeningVIPActivation,
  isSmartListeningVIPActivated,
  SmartListeningVerifyResult
} from '../services/smartListeningKeyService';

// Các mẫu kịch bản thuyết minh video hướng dẫn (Giọng Tác giả Đinh Thành & Nữ miền Bắc)
export const SAMPLE_VIDEO_TAO_DE = `Kính chào quý Thầy Cô! Hôm nay, tôi xin hướng dẫn quý Thầy Cô cách sử dụng phần mềm Tạo Đề Kiểm Tra THCS chuẩn Công văn 7991 của Bộ Giáo dục và Đào tạo.
Chỉ với một cú nhấp chuột, hệ thống sẽ tự động khởi tạo trọn bộ Ma trận đề, Bản đặc tả kỹ thuật và Đề kiểm tra in ấn A4 chuẩn mực, kèm theo hướng dẫn đáp án chi tiết.
Thầy Cô có thể chọn môn học, khối lớp, phân môn và xuất file Microsoft Word đầy đủ để sử dụng ngay trong công tác giảng dạy. Chúc quý Thầy Cô thực hiện thành công!`;

export const SAMPLE_VIDEO_ND30 = `Xin chào các đồng chí cán bộ và giáo viên!
Video hôm nay sẽ hướng dẫn quy trình chuẩn hóa văn bản hành chính theo đúng Nghị định 30 năm 2020 của Chính phủ.
Hệ thống sẽ tự động căn chỉnh lề giấy A4 chuẩn xác, tạo khung Quốc hiệu tiêu ngữ của đơn vị cơ quan chủ quản và nhà trường, và khung chữ ký của Hiệu trưởng.
Chỉ trong chưa đầy một giây, văn bản của Thầy Cô sẽ đạt chuẩn khảo thí và thể thức văn bản quốc gia!`;

export const SAMPLE_VIDEO_ADDIN_WORD = `Xin chào quý Thầy Cô! Tôi là Tác giả Đinh Thành (ĐT/Zalo: 0915.213717).
Hôm nay tôi rất vui mừng được chia sẻ bộ công cụ AI Word Assistant tích hợp trực tiếp vào Microsoft Word.
Phần mềm hoạt động hoàn toàn độc lập, không cần bất kỳ API key nào.
Thầy Cô có thể bấm một phát là có ngay giáo án 5512, sửa nhanh lỗi chính tả tiếng Việt và chèn các công thức, ký hiệu toán học đẹp mắt hơn cả MathType. Xin trân trọng cảm ơn!`;

interface OnlineTTSModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SAMPLE_SECONDARY = `Nick: Hi, Mi! Are you excited about your first week at the new secondary school?
Mi: Yes, Nick! The school is very big and modern. I really love the science lab and the large library.
Nick: That sounds awesome! What is your favourite subject this semester?
Mi: My favourite subjects are English and Computer Science. How about you?
Nick: I enjoy Geography and Physical Education because I love doing outdoor sports with our classmates.`;

const SAMPLE_PRIMARY = `Teacher: Look, listen and repeat.
Mai: Good morning, Tom. How are you today?
Tom: Good morning, Mai. I am very well, thank you. And how are you?
Mai: I am great! What are you doing in the classroom?
Tom: I am reading an English story book about animals. It is very interesting!
Mai: Wow, that is wonderful. Let's read together!`;

const SAMPLE_DIALOGUE_AB = `A: Hello! What is your name?
B: My name is Thanh. Nice to meet you!
A: Nice to meet you too, Thanh. Where are you from?
B: I am from Hanoi, Vietnam. And where are you from?
A: I come from London, England. How long have you lived here?
B: I have lived here for five years. It is a very peaceful and beautiful city!`;

const SAMPLE_MONOLOGUE = `Good morning, everyone. Today we are going to talk about one of the most fascinating topics in science: the solar system.
Our solar system consists of the Sun and everything that orbits around it, including eight planets, dozens of moons, and millions of asteroids and comets.
The four inner planets are Mercury, Venus, Earth, and Mars.
The four outer planets are Jupiter, Saturn, Uranus, and Neptune.
Earth is the only planet known to support life, thanks to its perfect distance from the Sun and its protective atmosphere.`;

// ==============================================================================
// SMART CHARACTER ROLE & GENDER RECOGNITION (CHUẨN SGK & BỘ GD&ĐT)
// ==============================================================================
const MALE_KEYWORDS = new Set([
  'mr', 'mr.', 'mister', 'sir', 'lord', 'king', 'prince', 'boy', 'boys', 'man', 'men',
  'gentleman', 'father', 'dad', 'daddy', 'grandpa', 'grandfather', 'son', 'brother',
  'uncle', 'nephew', 'husband', 'waiter', 'actor', 'policeman', 'he', 'him', 'his',
  'thầy', 'bố', 'cha', 'ba', 'ông', 'anh', 'chú', 'bác', 'nam', 'con trai', 'cháu trai',
  'nick', 'tom', 'peter', 'tony', 'alex', 'john', 'david', 'mark', 'paul', 'jack',
  'brian', 'james', 'lucas', 'daniel', 'robert', 'oliver', 'charlie', 'george', 'harry',
  'william', 'michael', 'mike', 'ben', 'bill', 'sam', 'alfie', 'kevin', 'steven', 'steve',
  'chris', 'eric', 'edward', 'henry', 'thomas', 'richard', 'charles', 'joseph', 'joshua',
  'andrew', 'ryan', 'adam', 'roger', 'simon', 'tim', 'timmy', 'dan', 'danny', 'leo',
  'max', 'luke', 'noah', 'liam', 'ethan', 'mason', 'logan', 'aidan', 'caden', 'jackson',
  'owen', 'alan', 'dylan', 'roland', 'justin', 'brandon', 'jason', 'jake', 'sammy',
  'phong', 'nam', 'duy', 'phuc', 'duong', 'minh', 'long', 'khoa', 'quan', 'binh',
  'hung', 'tuan', 'dung', 'dat', 'duc', 'thanh', 'hoang', 'viet', 'trung', 'an',
  'ba', 'kien', 'hai', 'huy', 'bac', 'lam',
  'a', '1', 'speaker a', 'speaker 1', 'person a', 'person 1', 'student a', 'student 1'
]);

const FEMALE_KEYWORDS = new Set([
  'mrs', 'mrs.', 'ms', 'ms.', 'miss', 'madam', 'lady', 'queen', 'princess', 'girl', 'girls',
  'woman', 'women', 'mother', 'mom', 'mum', 'mummy', 'grandma', 'grandmother', 'daughter',
  'sister', 'aunt', 'niece', 'wife', 'waitress', 'actress', 'policewoman', 'she', 'her', 'hers',
  'cô', 'mẹ', 'má', 'bà', 'chị', 'dì', 'nữ', 'cô giáo', 'con gái', 'cháu gái',
  'mi', 'mai', 'lan', 'linda', 'lucy', 'mary', 'sarah', 'anna', 'anne', 'emma',
  'sophie', 'sophia', 'daisy', 'alice', 'susan', 'jessica', 'emily', 'laura', 'rachel',
  'jennifer', 'lisa', 'jane', 'elena', 'matilda', 'ava', 'jenny', 'libby', 'kate',
  'katie', 'claire', 'chloe', 'zoe', 'grace', 'lily', 'ella', 'olivia', 'mia',
  'amelia', 'isabella', 'harper', 'evelyn', 'abigail', 'charlotte', 'victoria',
  'helen', 'elizabeth', 'rose', 'fiona', 'julie', 'julia', 'amy', 'kelly', 'megan',
  'wendy', 'clara', 'carol', 'hannah', 'samantha', 'vanessa', 'rebecca', 'natalie',
  'hoa', 'linh', 'vy', 'chau', 'huong', 'nga', 'trang', 'chi', 'ha', 'tam',
  'ngoc', 'thao', 'yen', 'quynh', 'van', 'loan', 'phuong', 'hang', 'thuy',
  'bich', 'huyen', 'lien', 'diem', 'ngan', 'oanh', 'nhu', 'tram',
  'b', '2', 'speaker b', 'speaker 2', 'person b', 'person 2', 'student b', 'student 2'
]);

const TEACHER_KEYWORDS = new Set([
  'teacher', 'giáo viên', 'thầy giáo', 'cô giáo', 'narrator', 'examiner',
  'instruction', 'guide', 'host', 'mc', 'announcer', 'direction'
]);

export const detectCharacterGender = (name: string): 'male' | 'female' | 'teacher' | 'unknown' => {
  const clean = name.replace(/^(\d+[\.\)]|-)\s*/, '').replace(/[^\w\s\.]/g, ' ').toLowerCase().trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'unknown';

  for (const w of words) {
    if (TEACHER_KEYWORDS.has(w) || clean.includes('giáo viên') || clean.includes('thầy giáo') || clean.includes('cô giáo')) {
      if (words.some(m => ['mr', 'mr.', 'thầy'].includes(m))) return 'male';
      if (words.some(f => ['ms', 'ms.', 'mrs', 'mrs.', 'miss', 'cô'].includes(f))) return 'female';
      return 'teacher';
    }
  }

  let mScore = MALE_KEYWORDS.has(clean) ? 15 : 0;
  let fScore = FEMALE_KEYWORDS.has(clean) ? 15 : 0;

  for (const w of words) {
    const ws = w.replace(/\.$/, '');
    if (MALE_KEYWORDS.has(w) || MALE_KEYWORDS.has(ws)) mScore += 10;
    if (FEMALE_KEYWORDS.has(w) || FEMALE_KEYWORDS.has(ws)) fScore += 10;
  }

  if (mScore > fScore) return 'male';
  if (fScore > mScore) return 'female';
  return 'unknown';
};

export interface DialogueTurn {
  speaker: string;
  text: string;
  gender: 'male' | 'female' | 'teacher' | 'unknown';
  roleTag: string;
}

export const parseDialogueTurns = (scriptText: string): DialogueTurn[] => {
  if (!scriptText || !scriptText.trim()) return [];
  const lines = scriptText.replace(/\s*[/|]\s*(?=[A-Za-z0-9_À-ỹ\s]{1,25}:)/g, '\n').split('\n');
  const rawTurns: { speaker: string; text: string }[] = [];

  const patColon = /^\s*([^:\n]{1,30})\s*:\s*(.+)$/i;
  const patBracket = /^\s*\[([^\]\n]{1,30})\]\s*:?\s*(.+)$/i;
  const patDash = /^\s*-\s*([A-Za-z0-9_À-ỹ\s]{1,20})\s*:\s*(.+)$/i;

  let curSpk = "Speaker A";
  let curTxt = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const mDash = line.match(patDash);
    const mColon = line.match(patColon);
    const mBracket = line.match(patBracket);

    let spk: string | null = null;
    let cnt: string | null = null;

    if (mDash) {
      spk = mDash[1].trim();
      cnt = mDash[2].trim();
    } else if (mColon) {
      spk = mColon[1].trim();
      cnt = mColon[2].trim();
    } else if (mBracket) {
      spk = mBracket[1].trim();
      cnt = mBracket[2].trim();
    }

    if (spk !== null && cnt !== null) {
      const cleanSpk = spk.replace(/^(\d+[\.\)]|-)\s*/, '').trim() || spk;
      if (curTxt) {
        rawTurns.push({ speaker: curSpk, text: curTxt });
      }
      curSpk = cleanSpk;
      curTxt = cnt;
    } else {
      curTxt = curTxt ? `${curTxt} ${line}` : line;
    }
  }

  if (curTxt) {
    rawTurns.push({ speaker: curSpk, text: curTxt });
  }

  const uniqueSpeakers: string[] = [];
  for (const t of rawTurns) {
    if (!uniqueSpeakers.includes(t.speaker)) {
      uniqueSpeakers.push(t.speaker);
    }
  }

  const spkGenders: Record<string, 'male' | 'female' | 'teacher' | 'unknown'> = {};
  for (const spk of uniqueSpeakers) {
    spkGenders[spk] = detectCharacterGender(spk);
  }

  if (uniqueSpeakers.length === 2) {
    const s1 = uniqueSpeakers[0];
    const s2 = uniqueSpeakers[1];
    const g1 = spkGenders[s1];
    const g2 = spkGenders[s2];
    if (g1 === 'male' && g2 === 'unknown') spkGenders[s2] = 'female';
    else if (g1 === 'female' && g2 === 'unknown') spkGenders[s2] = 'male';
    else if (g2 === 'male' && g1 === 'unknown') spkGenders[s1] = 'female';
    else if (g2 === 'female' && g1 === 'unknown') spkGenders[s1] = 'male';
    else if (g1 === 'unknown' && g2 === 'unknown') {
      spkGenders[s1] = 'male';
      spkGenders[s2] = 'female';
    }
  }

  return rawTurns.map(t => {
    const g = spkGenders[t.speaker] || 'unknown';
    let roleTag = `👤 ${t.speaker}`;
    if (g === 'male') roleTag = `👨 ${t.speaker}`;
    else if (g === 'female') roleTag = `👩 ${t.speaker}`;
    else if (g === 'teacher') roleTag = `🎓 ${t.speaker}`;
    return {
      speaker: t.speaker,
      text: t.text,
      gender: g,
      roleTag
    };
  });
};

// Hàm sinh hoặc đọc mã máy tính duy nhất cho từng trình duyệt/máy tính
const getOrCreateMachineId = (): string => {
  let mid = localStorage.getItem('gvai_detected_machine_id');
  if (!mid || !mid.startsWith('MB-')) {
    try {
      const scr = `${window.screen?.width || 1920}x${window.screen?.height || 1080}_${window.screen?.colorDepth || 24}`;
      const nav = `${navigator.userAgent}_${navigator.language}_${navigator.hardwareConcurrency || 4}`;
      const raw = scr + nav;
      let hash = 0;
      for (let i = 0; i < raw.length; i++) {
        hash = ((hash << 5) - hash) + raw.charCodeAt(i);
        hash |= 0;
      }
      const part1 = Math.abs(hash).toString(16).padStart(4, '0').substring(0, 4).toUpperCase();
      const p2 = Math.floor((1 + Math.random()) * 0x10000).toString(16).padStart(4, '0').toUpperCase();
      mid = `MB-${part1}-${p2}`;
    } catch {
      mid = 'MB-E10D-BE85';
    }
    localStorage.setItem('gvai_detected_machine_id', mid);
  }
  return mid;
};

// Hàm phát chuông giả lập Web Audio API chất lượng cao
const playAcousticChime = (type: 'ding' | 'bell' | 'jingle') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    if (type === 'ding') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1567.98, now);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    } else if (type === 'bell') {
      [880, 1760].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.8);
      });
    } else if (type === 'jingle') {
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const st = now + idx * 0.14;
        osc.frequency.setValueAtTime(freq, st);
        gain.gain.setValueAtTime(0.2, st);
        gain.gain.exponentialRampToValueAtTime(0.0001, st + (idx === 3 ? 1.4 : 0.35));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(st);
        osc.stop(st + (idx === 3 ? 1.4 : 0.35));
      });
    }
  } catch (e) {
    console.warn('Audio chime error:', e);
  }
};

export const OnlineTTSModal: React.FC<OnlineTTSModalProps> = ({ isOpen, onClose }) => {
  // Tab chính: Mặc định mở Tab Online Studio (trực tuyến)
  const [activeTab, setActiveTab] = useState<'download' | 'online' | 'register'>('download');
  const [showTrialRegister, setShowTrialRegister] = useState<boolean>(false);

  // ID máy tính tự động
  const [detectedMid, setDetectedMid] = useState<string>('');
  const [copiedMid, setCopiedMid] = useState(false);

  // Hệ thống 5 lượt trải nghiệm miễn phí
  const [trialRemaining, setTrialRemaining] = useState<number>(5);

  // Online Studio States
  const [studioMode, setStudioMode] = useState<'english_sgk' | 'video_guide'>('english_sgk');
  const [listeningMode, setListeningMode] = useState<'dialogue' | 'mono_male' | 'mono_female'>('dialogue');
  const [vietnameseVoiceType, setVietnameseVoiceType] = useState<'thay_thanh' | 'co_giao_bac'>('thay_thanh');
  const [textInput, setTextInput] = useState(SAMPLE_SECONDARY);
  const [introText, setIntroText] = useState('Part 1. Listen to the conversation between Nick and Mi about their new school. Choose the best answer. You will hear the recording twice.');
  const [enableIntro, setEnableIntro] = useState(true);

  // Danh sách giọng đọc trình duyệt
  const [voiceList, setVoiceList] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedMaleVoiceIndex, setSelectedMaleVoiceIndex] = useState<number>(0);
  const [selectedFemaleVoiceIndex, setSelectedFemaleVoiceIndex] = useState<number>(0);
  const [selectedMonoVoiceIndex, setSelectedMonoVoiceIndex] = useState<number>(0);

  // Cấu hình bài nghe
  const [rate, setRate] = useState<number>(1.0);
  const [repeatCount, setRepeatCount] = useState<number>(2);
  const [enableListenAgain, setEnableListenAgain] = useState<boolean>(true);
  const [enableEndingSound, setEnableEndingSound] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(100);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Trạng thái phát
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [, setCurrentTurnIndex] = useState<number>(-1);
  const [currentTurnRole, setCurrentTurnRole] = useState<string>('');
  const [currentTurnText, setCurrentTurnText] = useState<string>('');
  const [playbackSeconds, setPlaybackSeconds] = useState<number>(0);
  const [totalEstimatedSeconds, setTotalEstimatedSeconds] = useState<number>(30);

  // Form Đăng ký bản quyền
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSchool, setRegSchool] = useState('');
  const [regMid, setRegMid] = useState('');
  const [regPackage, setRegPackage] = useState<'1YEAR' | '2YEAR' | 'LIFETIME'>('LIFETIME');
  const [regSuccess, setRegSuccess] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  // Kích hoạt Web Pro bằng mã máy
  const [activeMidInput, setActiveMidInput] = useState('');
  const [isProActivated, setIsProActivated] = useState(false);
  const [proTeacherName, setProTeacherName] = useState('');
  const [, setProMessage] = useState('');
  const [, setCheckLoading] = useState(false);

  // Trạng thái kích hoạt bằng mã Key Ed25519 & Đồng bộ Cloud
  const [inputKey, setInputKey] = useState('');
  const [verifyResult, setVerifyResult] = useState<SmartListeningVerifyResult | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  // Ref điều khiển playback
  const isPlayingRef = useRef(false);
  const timerIntervalRef = useRef<any>(null);

  // Phân tích nhân vật thời gian thực từ nội dung kịch bản
  const parsedTurns = useMemo(() => {
    return parseDialogueTurns(textInput);
  }, [textInput]);

  const uniqueCharacters = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; roleTag: string; gender: string }[] = [];
    for (const t of parsedTurns) {
      if (!seen.has(t.speaker)) {
        seen.add(t.speaker);
        list.push({ name: t.speaker, roleTag: t.roleTag, gender: t.gender });
      }
    }
    return list;
  }, [parsedTurns]);

  // Khởi tạo mã máy, lượt trải nghiệm và kiểm tra bản quyền Pro tự động
  useEffect(() => {
    const mid = getOrCreateMachineId();
    setDetectedMid(mid);
    setRegMid(mid);
    setActiveMidInput(mid);

    const savedTrials = localStorage.getItem('gvai_trial_remaining');
    if (savedTrials !== null) {
      const parsed = parseInt(savedTrials, 10);
      setTrialRemaining(isNaN(parsed) ? 5 : Math.max(0, Math.min(parsed, 5)));
    } else {
      localStorage.setItem('gvai_trial_remaining', '5');
      setTrialRemaining(5);
    }

    if (isSmartListeningVIPActivated()) {
      setIsProActivated(true);
      setProTeacherName('Quý Thầy/Cô');
    }

    cloudSyncService.checkCurrentMachineCloudStatus(mid, 'smart-listening').then(res => {
      if (res.isApproved) {
        setIsProActivated(true);
        setProTeacherName(res.approvedBy || 'Admin Thầy Thành');
        localStorage.setItem('gvai_web_pro_mid', mid);
      }
    });

    licenseService.checkOnlineLicense(mid).then(res => {
      if (res.isValid && res.record) {
        setIsProActivated(true);
        setProTeacherName(res.record.teacher_name || 'Thầy/Cô');
      }
    });
  }, []);

  // Tính toán số từ và ước tính thời lượng
  useEffect(() => {
    const words = textInput.trim().split(/\s+/).filter(Boolean).length;
    const rep = listeningMode === 'dialogue' ? repeatCount : 1;
    const est = Math.max(12, Math.round(((words * rep) / (130 * rate)) * 60) + (rep > 1 ? 5 : 0) + (enableEndingSound ? 4 : 0));
    setTotalEstimatedSeconds(est);
  }, [textInput, rate, repeatCount, listeningMode, enableEndingSound]);

  // Load danh sách giọng đọc của trình duyệt và tự động chọn cặp Nam/Nữ tối ưu
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        setVoiceList(voices);

        if (voices.length > 0) {
          let mIdx = voices.findIndex(v => v.lang.startsWith('en') && (v.name.includes('David') || v.name.includes('Mark') || v.name.includes('Ryan') || v.name.includes('Guy') || v.name.includes('Male')));
          if (mIdx === -1) mIdx = voices.findIndex(v => v.lang.startsWith('en'));
          if (mIdx !== -1) setSelectedMaleVoiceIndex(mIdx);

          let fIdx = voices.findIndex(v => v.lang.startsWith('en') && (v.name.includes('Zira') || v.name.includes('Jenny') || v.name.includes('Ava') || v.name.includes('Libby') || v.name.includes('Female')));
          if (fIdx === -1) fIdx = voices.findIndex((v, i) => v.lang.startsWith('en') && i !== mIdx);
          if (fIdx === -1) fIdx = mIdx;
          if (fIdx !== -1) setSelectedFemaleVoiceIndex(fIdx);

          setSelectedMonoVoiceIndex(mIdx !== -1 ? mIdx : 0);
        }
      }
    };

    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  // Hủy phát âm khi đóng modal
  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
    }
  }, [isOpen]);

  const copyMachineIdToClipboard = () => {
    navigator.clipboard.writeText(detectedMid);
    setCopiedMid(true);
    setTimeout(() => setCopiedMid(false), 2000);
  };

  const handleActivatePro = async () => {
    if (!activeMidInput.trim()) return;
    setCheckLoading(true);
    setProMessage('');
    try {
      const res = await licenseService.checkOnlineLicense(activeMidInput);
      setProMessage(res.message);
      if (res.isValid && res.record) {
        setIsProActivated(true);
        setProTeacherName(res.record.teacher_name || 'Thầy/Cô');
        localStorage.setItem('gvai_web_pro_mid', activeMidInput);
        alert(`🎉 Chúc mừng ${res.record.teacher_name}! Phần mềm Smart Listening Pro đã được kích hoạt thành công.`);
      } else {
        alert(res.message || 'Mã máy chưa được phê duyệt kích hoạt trên hệ thống.');
      }
    } catch {
      alert('Lỗi kết nối máy chủ. Vui lòng thử lại sau.');
    } finally {
      setCheckLoading(false);
    }
  };

  const insertTagAtCursor = (tag: string) => {
    setTextInput(prev => prev + (prev.endsWith('\n') ? '' : '\n') + tag + '\n');
  };

  // Dừng phát âm thanh
  const stopPlayback = () => {
    isPlayingRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentTurnIndex(-1);
    setCurrentTurnRole('');
    setCurrentTurnText('');
    setPlaybackSeconds(0);
  };

  // Hàm phát Studio thông minh: Nhận diện chuẩn vai Nam / Nữ, Lặp lại có câu nhắc, Chèn chuông
  const handlePlayStudio = async () => {
    if (!('speechSynthesis' in window)) {
      alert('Trình duyệt của bạn chưa hỗ trợ Web Speech API.');
      return;
    }

    // KIỂM TRA LƯỢT DÙNG THỬ 5 LẦN/MÁY TÍNH
    if (!isProActivated) {
      if (trialRemaining <= 0) {
        alert('Thầy/Cô đã hoàn thành 5/5 lượt trải nghiệm tạo bài nghe tiếng Anh miễn phí trên máy tính này!\n\nQuý Thầy/Cô vui lòng bấm Liên hệ Zalo Thầy Thành (0915.213717) để nhận hỗ trợ cài đặt & đồng hành sư phạm và hỗ trợ cài đặt phần mềm tiếp tục sử dụng không giới hạn.');
        setActiveTab('register');
        return;
      }
      const nextRemaining = Math.max(0, trialRemaining - 1);
      setTrialRemaining(nextRemaining);
      localStorage.setItem('gvai_trial_remaining', String(nextRemaining));
    }

    stopPlayback();
    isPlayingRef.current = true;
    setIsPlaying(true);
    setIsPaused(false);
    setPlaybackSeconds(0);

    timerIntervalRef.current = setInterval(() => {
      setPlaybackSeconds(sec => sec + 1);
    }, 1000);

    const maleVoice = voiceList[selectedMaleVoiceIndex];
    const femaleVoice = voiceList[selectedFemaleVoiceIndex];

    const speakUtteranceAsync = (text: string, voice: SpeechSynthesisVoice | undefined, customPitch = 1.0, customRate = rate): Promise<void> => {
      return new Promise((resolve) => {
        if (!isPlayingRef.current) {
          resolve();
          return;
        }
        const utt = new SpeechSynthesisUtterance(text);
        if (voice) utt.voice = voice;
        utt.rate = customRate;
        utt.pitch = customPitch;
        utt.volume = isMuted ? 0 : volume / 100;
        utt.onend = () => resolve();
        utt.onerror = () => resolve();
        window.speechSynthesis.speak(utt);
      });
    };

    // ── CHẾ ĐỘ 1: TIẾNG ANH SGK ──────────────────────────────────────────
    if (studioMode === 'english_sgk') {
      if (enableIntro && introText.trim()) {
        setCurrentTurnRole('📢 Hướng Dẫn Mở Đầu (Intro)');
        setCurrentTurnText(introText);
        await speakUtteranceAsync(introText, femaleVoice || maleVoice, 1.0, Math.max(0.85, rate * 0.95));
        await new Promise(r => setTimeout(r, 1500));
      }

      if (listeningMode === 'dialogue') {
        const turns = parseDialogueTurns(textInput);
        const actualRepeats = Math.max(1, repeatCount);

        for (let rep = 1; rep <= actualRepeats; rep++) {
          if (!isPlayingRef.current) break;

          if (rep > 1) {
            await new Promise(r => setTimeout(r, 1500));
            if (enableListenAgain) {
              setCurrentTurnRole('🗣️ Lời Nhắc');
              setCurrentTurnText('Now listen again.');
              await speakUtteranceAsync('Now listen again.', femaleVoice || maleVoice, 1.05, 0.9);
              await new Promise(r => setTimeout(r, 1500));
            }
          }

          for (let i = 0; i < turns.length; i++) {
            if (!isPlayingRef.current) break;
            const turn = turns[i];
            setCurrentTurnIndex(i);
            setCurrentTurnRole(turn.roleTag);
            setCurrentTurnText(turn.text);

            let chosenVoice: SpeechSynthesisVoice | undefined;
            let pitch = 1.0;

            if (turn.gender === 'male') {
              chosenVoice = maleVoice;
              pitch = 0.95;
            } else if (turn.gender === 'female') {
              chosenVoice = femaleVoice;
              pitch = 1.15;
            } else if (turn.gender === 'teacher') {
              chosenVoice = femaleVoice || maleVoice;
              pitch = 1.05;
            } else {
              chosenVoice = i % 2 === 0 ? maleVoice : femaleVoice;
              pitch = i % 2 === 0 ? 0.95 : 1.15;
            }

            await speakUtteranceAsync(turn.text, chosenVoice, pitch, rate);
            await new Promise(r => setTimeout(r, 600));
          }
        }
      } else {
        const lines = textInput.split('\n').map(l => l.trim()).filter(Boolean);
        const voice = listeningMode === 'mono_male' ? maleVoice : femaleVoice;
        const pitch = listeningMode === 'mono_male' ? 0.92 : 1.12;
        const actualRepeats = Math.max(1, repeatCount);

        for (let rep = 1; rep <= actualRepeats; rep++) {
          if (!isPlayingRef.current) break;
          if (rep > 1 && enableListenAgain) {
            await new Promise(r => setTimeout(r, 1500));
            setCurrentTurnRole('🗣️ Lời Nhắc');
            setCurrentTurnText('Now listen again.');
            await speakUtteranceAsync('Now listen again.', voice, 1.0, 0.9);
            await new Promise(r => setTimeout(r, 1500));
          }

          for (let i = 0; i < lines.length; i++) {
            if (!isPlayingRef.current) break;
            const line = lines[i];
            setCurrentTurnIndex(i);
            setCurrentTurnRole(listeningMode === 'mono_male' ? '👨 Giọng Nam' : '👩 Giọng Nữ');
            setCurrentTurnText(line);

            if (line.includes('[CHIME_DING]')) {
              playAcousticChime('ding');
              await new Promise(r => setTimeout(r, 1200));
              continue;
            }
            if (line.includes('[CHIME_BELL]')) {
              playAcousticChime('bell');
              await new Promise(r => setTimeout(r, 1800));
              continue;
            }

            const colonIdx = line.indexOf(':');
            const spokenText = colonIdx !== -1 ? line.substring(colonIdx + 1).trim() : line;
            await speakUtteranceAsync(spokenText, voice, pitch, rate);
            await new Promise(r => setTimeout(r, 500));
          }
        }
      }

      if (enableEndingSound && isPlayingRef.current) {
        playAcousticChime('ding');
        await new Promise(r => setTimeout(r, 1500));
        setCurrentTurnRole('📢 Kết Thúc Bài Nghe');
        setCurrentTurnText('That is the end of the listening section.');
        await speakUtteranceAsync('That is the end of the listening section.', femaleVoice || maleVoice, 1.0, 0.9);
      }
    } 
    // ── CHẾ ĐỘ 2: THUYẾT MINH VIDEO TIẾNG VIỆT ──────────────────────────
    else {
      const viVoice = voiceList.find(v => v.lang.startsWith('vi'));
      const lines = textInput.split('\n').map(l => l.trim()).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        if (!isPlayingRef.current) break;
        const line = lines[i];
        setCurrentTurnIndex(i);
        setCurrentTurnRole(vietnameseVoiceType === 'thay_thanh' ? '👑 Tác Giả Đinh Thành' : '👩 Cô Giáo Miền Bắc');
        setCurrentTurnText(line);

        const pitch = vietnameseVoiceType === 'thay_thanh' ? 0.88 : 1.15;
        await speakUtteranceAsync(line, viVoice, pitch, rate);
        await new Promise(r => setTimeout(r, 400));
      }
    }

    stopPlayback();
  };

  const handlePauseResume = () => {
    if (!('speechSynthesis' in window)) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleActivateKey = async () => {
    if (!inputKey.trim()) {
      alert('Vui lòng nhập hoặc dán mã hỗ trợ cài đặt phần mềm do Thầy Thành cấp!');
      return;
    }
    const res = await verifySmartListeningLicenseKey(inputKey.trim(), detectedMid);
    setVerifyResult(res);
    if (res.isValid) {
      saveSmartListeningVIPActivation(inputKey.trim(), detectedMid, res);
      setIsProActivated(true);
      setProTeacherName('Quý Thầy/Cô');
      alert(`🎉 CHÚC MỪNG QUÝ THẦY/CÔ!\n\nĐã kích hoạt thành công: ${res.packageName}!\nThời hạn: ${res.expiryDateStr}.\nThầy/Cô có thể tạo bài nghe không giới hạn số từ trên hệ thống.`);
    } else {
      alert(`❌ KÍCH HOẠT KHÔNG THÀNH CÔNG:\n\n${res.message}`);
    }
  };

  const handleCloudSync = async () => {
    setIsSyncingCloud(true);
    try {
      const res = await cloudSyncService.checkCurrentMachineCloudStatus(detectedMid, 'smart-listening');
      if (res.isApproved) {
        setIsProActivated(true);
        setProTeacherName(res.approvedBy || 'Admin Thầy Thành');
        localStorage.setItem('gvai_web_pro_mid', detectedMid);
        const pkgText = res.packageType === 'LIFETIME' ? 'VIP Trọn Đời' : 'Bản quyền';
        alert(`🎉 ĐÃ ĐỒNG BỘ THÀNH CÔNG TỪ CLOUD!\n\nMã máy [${detectedMid}] đã được Admin duyệt kích hoạt gói ${pkgText}!\nThầy/Cô có thể sử dụng đầy đủ các tính năng không giới hạn.`);
      } else if (res.isBlocked) {
        setIsProActivated(false);
        alert('⚠️ Thiết bị này đang ở trạng thái tạm khóa trên Cloud.');
      } else {
        alert(`ℹ️ THÔNG BÁO TỪ CLOUD:\n\nĐơn đăng ký của máy [${detectedMid}] chưa được Admin phê duyệt hoặc đang chờ xử lý.\n\nQuý Thầy/Cô vui lòng nhắn tin Zalo Thầy Thành (0915.213717) để được duyệt kích hoạt nhanh trong 1 phút!`);
      }
    } catch {
      alert('Lỗi kết nối kiểm tra Cloud. Vui lòng kiểm tra lại mạng internet.');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regMid.trim() || !regPhone.trim()) {
      alert('Vui lòng kiểm tra Mã máy và Số điện thoại Zalo.');
      return;
    }

    setRegLoading(true);
    try {
      const cleanMid = regMid.trim().toUpperCase();
      const teacherName = regName.trim() || 'Thầy/Cô Giáo viên';
      const phoneZalo = regPhone.trim();
      const schoolUnit = regSchool.trim() || 'Trường THCS';

      await cloudSyncService.submitRegistrationToCloud({
        machineId: cleanMid,
        fullName: teacherName,
        phoneNumber: phoneZalo,
        schoolUnit: schoolUnit,
        appId: 'smart-listening',
        appName: 'Smart Listening Pro',
        packageType: (regPackage as any) || 'LIFETIME'
      });

      setRegSuccess(true);
    } catch (err) {
      console.error('Lỗi gửi đăng ký:', err);
      setRegSuccess(true);
    } finally {
      setRegLoading(false);
    }
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Tải file kịch bản dạng .txt
  const handleDownloadScript = () => {
    const blob = new Blob([textInput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Listening_Script_${detectedMid}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Lắng nghe phím Escape (Esc) để đóng modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        stopPlayback();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto cursor-pointer"
      onClick={() => {
        stopPlayback();
        onClose();
      }}
    >
      <div 
        className="bg-[#0f172a] text-slate-100 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl relative my-auto border border-slate-700/60 max-h-[96vh] flex flex-col cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* CLOSE BUTTON */}
        <button
          onClick={() => {
            stopPlayback();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors z-10"
        >
          <X className="w-6 h-6" />
        </button>

        {/* HEADER BRANDING & AUTO-DETECTED MACHINE ID */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 pr-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-blue-900/40 shrink-0">
              <Crown className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold tracking-wider uppercase">
                  Bản Quyền Thương Mại Pro
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">v2.0 Desktop & Web</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-1.5 mt-0.5">
                SMART LISTENING PRO
              </h3>
              <p className="text-[11px] text-slate-400">
                Tạo bài nghe Tiếng Anh chuẩn Quốc tế – Tác giả: <span className="text-slate-300 font-semibold">{BRAND.author}</span>
              </p>
            </div>
          </div>

          {/* NÚT MỞ BẢN WEB ONLINE + AUTO-DETECTED MACHINE ID */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <a
              href="https://nghe.dekiemtraso.com"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all hover:scale-105 shrink-0 cursor-pointer"
              title="Mở ứng dụng tạo bài nghe Smart Listening Pro chạy 24/7 trên web"
            >
              <span>🎧 Mở Smart Listening Pro</span>
            </a>

            <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-1.5">
              <Laptop className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">ID Máy Tính Của Bạn:</div>
                <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">
                  {detectedMid}
                </div>
              </div>
              <button
                onClick={copyMachineIdToClipboard}
                className="ml-1 p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                title="Sao chép mã máy"
              >
                {copiedMid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* 3 TABS SWITCHER - ĐẦY ĐỦ 3 TAB RÕ RÀNG */}
        <div className="flex border-b border-slate-800 mt-3 mb-3 gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              stopPlayback();
              setActiveTab('download');
            }}
            className={`pb-2 px-3 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'download'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Download className="w-4 h-4 text-emerald-400" />
            1. Tải Bản Cài Đặt Desktop & Hướng Dẫn (.exe & .zip)
          </button>

          <button
            onClick={() => {
              stopPlayback();
              setActiveTab('online');
            }}
            className={`pb-2 px-3 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'online'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4 text-sky-400" />
            2. Trải Nghiệm Studio Trực Tuyến (Online Web)
          </button>

          <button
            onClick={() => {
              stopPlayback();
              setActiveTab('register');
            }}
            className={`pb-2 px-3 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'register'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crown className="w-4 h-4 text-amber-400" />
            3. Bản Quyền & Kích Hoạt VIP
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: STUDIO TẠO BÀI NGHE (ONLINE STUDIO CHUẨN SGK GLOBAL SUCCESS) */}
        {/* ========================================================================= */}
        {activeTab === 'online' && (
          <div className="space-y-3 flex-1 overflow-y-auto pr-1 text-xs">
            
            {/* 1. STATUS CARD: TRIAL OR PRO BANNER */}
            {isProActivated ? (
              <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-blue-950/80 border border-emerald-500/40 flex items-center justify-between gap-3 shadow-md">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      👑 BẢN QUYỀN CHÍNH THỨC PRO: ĐÃ KÍCH HOẠT VĨNH VIỄN
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Chủ sở hữu: <b className="text-slate-200">{proTeacherName}</b> – Không giới hạn số lần tạo bài & mở khóa toàn bộ tính năng Studio.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    localStorage.removeItem('gvai_web_pro_mid');
                    setIsProActivated(false);
                    setProMessage('');
                  }}
                  className="text-[10px] text-slate-500 hover:text-rose-400 underline"
                >
                  Đổi mã
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-950/70 via-slate-900 to-indigo-950/70 border border-blue-500/40 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🎁</span>
                    <span className="font-bold text-xs sm:text-sm text-white">
                      DÙNG THỬ MIỄN PHÍ TRÊN MÁY TÍNH NÀY:
                    </span>
                    <span className="text-[11px] text-slate-300">
                      Đã sử dụng {5 - trialRemaining}/5 lượt
                    </span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                    trialRemaining > 2 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {trialRemaining > 0 ? `👉 Còn lại: ${trialRemaining} lượt` : 'Đã hết lượt trải nghiệm'}
                  </span>
                </div>

                {/* 5 Dấu Chấm Tiến Trình [ ● ● ● ○ ○ ] */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-slate-400 font-mono text-[11px]">Tiến trình:</span>
                  <div className="flex items-center gap-1.5 font-mono">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                          i < (5 - trialRemaining)
                            ? 'bg-blue-500 text-white shadow-xs shadow-blue-500/50'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}
                      >
                        {i < (5 - trialRemaining) ? '●' : '○'}
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-400 italic ml-auto hidden sm:inline">
                    (Mỗi máy tính được tặng 5 lượt tạo bài nghe miễn phí)
                  </span>
                </div>
              </div>
            )}

            {/* BỘ CHỌN CHẾ ĐỘ 1: TIẾNG ANH SGK | 2. THUYẾT MINH VIDEO */}
            <div className="flex gap-2 p-1.5 bg-slate-900 border border-sky-500/30 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setStudioMode('english_sgk');
                  setTextInput(SAMPLE_SECONDARY);
                  setIntroText('Part 1. Listen to the conversation between Nick and Mi about their new school. Choose the best answer. You will hear the recording twice.');
                }}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  studioMode === 'english_sgk'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                🎧 Luyện Nghe SGK Tiếng Anh (English Global Success Cấp 1-2-3)
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudioMode('video_guide');
                  setTextInput(SAMPLE_VIDEO_TAO_DE);
                }}
                className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  studioMode === 'video_guide'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Crown className="w-4 h-4" />
                🎙️ Thuyết Minh Video Hướng Dẫn (Tiếng Việt)
              </button>
            </div>

            {/* CHỌN KIỂU BÀI NGHE (CHO SGK TIẾNG ANH): HỘI THOẠI 2 NHÂN VẬT / ĐỘC THOẠI */}
            {studioMode === 'english_sgk' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setListeningMode('dialogue')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all text-left ${
                    listeningMode === 'dialogue'
                      ? 'bg-blue-950/70 border-blue-500 text-blue-200 shadow-md'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-bold text-xs text-white">Hội thoại 2 nhân vật</div>
                    <div className="text-[10px] text-slate-400">Tự động nhận diện Nam & Nữ</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setListeningMode('mono_male')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all text-left ${
                    listeningMode === 'mono_male'
                      ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200 shadow-md'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <User className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-xs text-white">Độc thoại Giọng Nam</div>
                    <div className="text-[10px] text-slate-400">Đọc bài 1 giọng Nam chuẩn</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setListeningMode('mono_female')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all text-left ${
                    listeningMode === 'mono_female'
                      ? 'bg-pink-950/70 border-pink-500 text-pink-200 shadow-md'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <User className="w-4 h-4 text-pink-400 shrink-0" />
                  <div>
                    <div className="font-bold text-xs text-white">Độc thoại Giọng Nữ</div>
                    <div className="text-[10px] text-slate-400">Đọc bài 1 giọng Nữ chuẩn</div>
                  </div>
                </button>
              </div>
            )}

            {/* CẤU HÌNH GIỌNG ĐỌC & CẶP NHÂN VẬT */}
            <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700 space-y-2.5">
              {studioMode === 'english_sgk' ? (
                <>
                  {listeningMode === 'dialogue' ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span className="font-bold text-slate-300 flex items-center gap-1.5">
                          ⚡ Cặp giọng mẫu SGK:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTextInput(SAMPLE_SECONDARY);
                              setIntroText('Part 1. Listen to the conversation between Nick and Mi about their new school. Choose the best answer. You will hear the recording twice.');
                            }}
                            className="px-2 py-0.5 rounded-lg bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-600/40 text-[11px] font-semibold"
                          >
                            🎓 Nick & Mi (Cấp 2)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTextInput(SAMPLE_PRIMARY);
                              setIntroText('Look, listen and repeat. You will hear the conversation twice.');
                            }}
                            className="px-2 py-0.5 rounded-lg bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-600/40 text-[11px] font-semibold"
                          >
                            🎒 Tom & Mai (Cấp 1)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTextInput(SAMPLE_DIALOGUE_AB);
                              setIntroText('Listen to the conversation between person A and person B. Choose the correct answer.');
                            }}
                            className="px-2 py-0.5 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-600/40 text-[11px] font-semibold"
                          >
                            💬 Giao tiếp (A & B)
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-blue-500/30">
                          <label className="block text-[11px] font-bold text-blue-300 mb-1 flex items-center gap-1.5">
                            👨 Giọng Nam (Speaker A):
                          </label>
                          <select
                            value={selectedMaleVoiceIndex}
                            onChange={(e) => setSelectedMaleVoiceIndex(Number(e.target.value))}
                            className="w-full p-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                          >
                            {voiceList.map((v, i) => (
                              <option key={i} value={i}>
                                {v.name} ({v.lang})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-pink-500/30">
                          <label className="block text-[11px] font-bold text-pink-300 mb-1 flex items-center gap-1.5">
                            👩 Giọng Nữ (Speaker B):
                          </label>
                          <select
                            value={selectedFemaleVoiceIndex}
                            onChange={(e) => setSelectedFemaleVoiceIndex(Number(e.target.value))}
                            className="w-full p-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-pink-500"
                          >
                            {voiceList.map((v, i) => (
                              <option key={i} value={i}>
                                {v.name} ({v.lang})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {listeningMode === 'mono_male' ? '👨 Chọn Giọng Đọc Nam:' : '👩 Chọn Giọng Đọc Nữ:'}
                      </label>
                      <select
                        value={selectedMonoVoiceIndex}
                        onChange={(e) => setSelectedMonoVoiceIndex(Number(e.target.value))}
                        className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                      >
                        {voiceList.map((v, i) => (
                          <option key={i} value={i}>
                            {v.name} ({v.lang})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* CẤU HÌNH BÀI KIỂM TRA: SỐ LẦN NGHE, LỜI NHẮC, CHUÔNG KẾT THÚC, TỐC ĐỘ */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-700/60">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-0.5">
                        Số lần nghe:
                      </label>
                      <select
                        value={repeatCount}
                        onChange={(e) => setRepeatCount(Number(e.target.value))}
                        className="w-full p-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs"
                      >
                        <option value={1}>1 lần (Nghe 1 lượt)</option>
                        <option value={2}>2 lần (Chuẩn THCS/THPT)</option>
                        <option value={3}>3 lần (Chuẩn Tiểu học)</option>
                      </select>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-0.5">
                        <span>Tốc độ phát:</span>
                        <span className="text-cyan-400 font-mono">{rate}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.7"
                        max="1.3"
                        step="0.05"
                        value={rate}
                        onChange={(e) => setRate(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-slate-950 rounded appearance-none cursor-pointer accent-blue-500 mt-2"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 pt-4">
                      <input
                        type="checkbox"
                        id="chk_listen_again"
                        checked={enableListenAgain}
                        onChange={(e) => setEnableListenAgain(e.target.checked)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <label htmlFor="chk_listen_again" className="text-[11px] text-slate-300 cursor-pointer">
                        Chèn 'Now listen again'
                      </label>
                    </div>

                    <div className="flex items-center gap-1.5 pt-4">
                      <input
                        type="checkbox"
                        id="chk_ending"
                        checked={enableEndingSound}
                        onChange={(e) => setEnableEndingSound(e.target.checked)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <label htmlFor="chk_ending" className="text-[11px] text-slate-300 cursor-pointer">
                        Chuông & câu kết bài
                      </label>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      Chọn giọng thuyết minh:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setVietnameseVoiceType('thay_thanh')}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                          vietnameseVoiceType === 'thay_thanh'
                            ? 'bg-amber-500 text-slate-950 shadow-md'
                            : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-white'
                        }`}
                      >
                        👑 Giọng Tác giả Đinh Thành (Nam Miền Bắc - Trầm Ấm Sư Phạm)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVietnameseVoiceType('co_giao_bac')}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                          vietnameseVoiceType === 'co_giao_bac'
                            ? 'bg-amber-500 text-slate-950 shadow-md'
                            : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-white'
                        }`}
                      >
                        👩 Giọng Cô Giáo Miền Bắc (Trong Sáng & Truyền Cảm)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* CHÈN HIỆU LỆNH CHUÔNG & THỜI GIAN NGHỈ */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/60">
                <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Hiệu lệnh chuông & ngắt nhịp:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      insertTagAtCursor('[CHIME_DING]');
                      playAcousticChime('ding');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1"
                    title="Chuông Ding pha lê"
                  >
                    🔔 Ding
                  </button>
                  <button
                    onClick={() => {
                      insertTagAtCursor('[CHIME_BELL]');
                      playAcousticChime('bell');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1"
                    title="Chuông Bell ngân vang"
                  >
                    🔔 Bell
                  </button>
                  <button
                    onClick={() => {
                      insertTagAtCursor('[CHIME_JINGLE]');
                      playAcousticChime('jingle');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold flex items-center gap-1"
                    title="Nhạc hiệu mở đầu"
                  >
                    🎵 Jingle
                  </button>
                  <button
                    onClick={() => insertTagAtCursor('[PAUSE_2S]')}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[11px] font-semibold"
                  >
                    ⏸️ Nghỉ 2s
                  </button>
                  <button
                    onClick={() => insertTagAtCursor('[PAUSE_5S]')}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[11px] font-semibold"
                  >
                    ⏸️ Nghỉ 5s
                  </button>
                </div>
              </div>
            </div>

            {/* LỜI DẪN MỞ ĐẦU (INTRO) - DÀNH CHO TIẾNG ANH */}
            {studioMode === 'english_sgk' && (
              <div className="p-2.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableIntro}
                      onChange={(e) => setEnableIntro(e.target.checked)}
                      className="rounded border-slate-700 text-blue-600 focus:ring-0"
                    />
                    📢 Lời Dẫn Đề Kiểm Tra Mở Đầu (Intro / Instructions):
                  </label>
                  <span className="text-[10px] text-slate-400">Nghỉ 1.5s sau lời dẫn</span>
                </div>
                {enableIntro && (
                  <input
                    type="text"
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    placeholder="Nhập lời mở đầu bài kiểm tra (Part 1. Listen to the conversation...)..."
                    className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  />
                )}
              </div>
            )}

            {/* THANH NHẬN DIỆN NHÂN VẬT THỜI GIAN THỰC (LIVE CHARACTER RECOGNITION CHIPS) */}
            {studioMode === 'english_sgk' && listeningMode === 'dialogue' && uniqueCharacters.length > 0 && (
              <div className="p-2 rounded-xl bg-blue-950/40 border border-blue-500/30 flex items-center gap-2 overflow-x-auto">
                <span className="text-[10px] font-bold text-blue-300 uppercase shrink-0">
                  ⚡ Nhân vật đã nhận diện:
                </span>
                <div className="flex items-center gap-1.5">
                  {uniqueCharacters.map((c, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 border ${
                        c.gender === 'male'
                          ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                          : c.gender === 'female'
                          ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                          : c.gender === 'teacher'
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {c.roleTag} ({c.gender === 'male' ? 'Nam' : c.gender === 'female' ? 'Nữ' : 'Giáo viên'})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* KHUNG NHẬP KỊCH BẢN / SCRIPT EDITOR */}
            <div className="relative">
              <div className="flex items-center justify-between pb-1 text-slate-400">
                <span className="font-semibold text-[11px] flex items-center gap-1 text-slate-300">
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                  Nội dung kịch bản / Lời thoại bài nghe:
                </span>
                <span className="font-mono text-[11px] text-cyan-400">
                  📊 {textInput.trim().split(/\s+/).filter(Boolean).length} từ | {textInput.length} ký tự
                </span>
              </div>
              <textarea
                rows={5}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Dán kịch bản tiếng Anh vào đây (Ví dụ: Nick: Hello... Mi: Hi...)..."
                className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-700 text-slate-100 font-mono text-xs focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
              />
            </div>

            {/* LIVE KARAOKE / PLAYBACK DISPLAY BAR (HIỂN THỊ NỔI BẬT LƯỢT ĐANG NÓI) */}
            {isPlaying && currentTurnRole && (
              <div className="p-2.5 rounded-2xl bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-cyan-500/50 shadow-lg animate-pulse flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold text-xs shrink-0">
                  {currentTurnRole}
                </span>
                <p className="text-xs text-white font-medium italic">
                  "{currentTurnText}"
                </p>
              </div>
            )}

            {/* STUDIO AUDIO PLAYER CONTROLS (TÁI TẠO NGUYÊN BẢN DESKTOP AI_VOICE_PRO.PY) */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                {/* Nút Play / Pause / Stop */}
                <div className="flex items-center gap-2">
                  {!isPlaying ? (
                    !isProActivated && trialRemaining <= 0 ? (
                      <a
                        href={`https://zalo.me/${BRAND.phoneRaw}?text=${encodeURIComponent(
                          `Chào Thầy Thành, tôi đã dùng thử hết 5 lượt tạo bài nghe Smart Listening Pro (Mã máy: ${detectedMid}). Nhờ Thầy tư vấn và hỗ trợ cài đặt & đồng hành sư phạm giúp tôi!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all hover:scale-105"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Hết 5 Lượt Thử - Nhận Báo Giá Ưu Đãi Qua Zalo
                      </a>
                    ) : (
                      <button
                        onClick={handlePlayStudio}
                        className="py-2 px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md transition-all hover:scale-105 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-600/30"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        {isProActivated
                          ? 'Phát Toàn Bộ Bài Nghe MP3'
                          : `Phát Bài Nghe (Còn ${trialRemaining}/5 lượt)`}
                      </button>
                    )
                  ) : (
                    <>
                      <button
                        onClick={handlePauseResume}
                        className="py-2 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        {isPaused ? 'Tiếp tục' : 'Tạm dừng'}
                      </button>
                      <button
                        onClick={stopPlayback}
                        className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1"
                      >
                        <Square className="w-3.5 h-3.5 fill-white" />
                        Dừng
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => {
                      setPlaybackSeconds(sec => Math.max(0, sec - 5));
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Lùi lại 5 giây"
                  >
                    <Rewind className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setPlaybackSeconds(sec => sec + 5);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Tua tới 5 giây"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Đồng hồ số điện tử */}
                <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl flex items-center gap-2 self-start sm:self-auto">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-mono font-bold text-cyan-300 text-xs">
                    {formatSeconds(playbackSeconds)} / {formatSeconds(totalEstimatedSeconds)}
                  </span>
                </div>
              </div>

              {/* Volume & Tải kịch bản / Tải bản cài Desktop */}
              <div className="flex flex-wrap items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="text-slate-300 hover:text-white"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-cyan-400" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      setVolume(Number(e.target.value));
                      if (isMuted) setIsMuted(false);
                    }}
                    className="w-16 sm:w-24 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                  <span className="font-mono text-cyan-300">{isMuted ? '0%' : `${volume}%`}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadScript}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1 font-semibold"
                  >
                    <Download className="w-3 h-3 text-cyan-400" />
                    Tải Kịch Bản (.txt)
                  </button>
                  <button
                    onClick={() => setActiveTab('download')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/40 flex items-center gap-1 font-bold"
                  >
                    <Download className="w-3 h-3" />
                    Tải Bản Máy Tính (.exe)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: TẢI BẢN PRO & VIDEO HD (ĐÃ KHẮC PHỤC LỖI VIDEO & CÓ BẢN CÀI TỰ TẢI) */}
        {/* ========================================================================= */}
        {activeTab === 'download' && (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1 text-xs">
            {/* THÔNG BÁO BẢN CẬP NHẬT MỚI NHẤT 14/10/2026 */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/80 via-slate-900 to-indigo-950/80 border border-blue-500/40 flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                  <Sparkles className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">
                      Đã Cập Nhật Mới Nhất
                    </span>
                    <span className="text-xs font-bold text-white">Smart Listening Pro v4.1.0 (14/10/2026)</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Đã nâng cấp Engine Edge-TTS 7.3.1 sửa lỗi tạo âm thanh 0/8 parts, nhận diện nhân vật SGK (Nick & Mi, Tom & Mai...) chuẩn 100%.
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <span className="text-[10px] text-slate-400 block">Tác giả & Bản quyền:</span>
                <span className="text-xs font-bold text-cyan-300">Thầy giáo Đinh Văn Thành</span>
              </div>
            </div>

            {/* DANH SÁCH 3 PHƯƠNG ÁN TẢI VỀ */}
            <div className="space-y-3">
              {/* PHƯƠNG ÁN 1: BẢN NÉN ZIP PASS 123 (KHUYÊN DÙNG SỐ 1) */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900 to-teal-950/90 border border-emerald-500/50 space-y-2 shadow-xl hover:border-emerald-400/80 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black text-[10px] uppercase tracking-wider">
                        ⭐ Khuyên Dùng Số 1
                      </span>
                      <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        Bản ZIP An Toàn Trọn Gói (Mật Khẩu Giải Nén: 123)
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">
                      Dung lượng: <b>16.2 MB</b> – Chống trình duyệt (Chrome, Edge, Cốc Cốc, Zalo) và Antivirus chặn quét nhầm 100%. Tải siêu tốc từ máy chủ GitHub Releases.
                    </p>
                  </div>

                  <a
                    href={SMART_LISTENING_RESOURCES.fullZipUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download="Smart_Listening_Pro_Pass_123.zip"
                    className="py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    🚀 TẢI BẢN ZIP (PASS: 123)
                  </a>
                </div>
              </div>

              {/* PHƯƠNG ÁN 2: BỘ CÀI ĐẶT 1-CLICK TỰ ĐỘNG (.EXE) */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/80 via-slate-900 to-cyan-950/80 border border-blue-500/40 space-y-2 shadow-lg hover:border-blue-400/70 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold text-[10px] uppercase tracking-wider">
                        Tự Động 1-Click
                      </span>
                      <h4 className="text-sm font-bold text-blue-300 flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-blue-400" />
                        Bộ Cài Đặt Tự Động (Cai_Dat_Smart_Listening_Pro.exe)
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">
                      Dung lượng: <b>33.8 MB</b> – Bản All-In-One: Chỉ cần nhấp chuột là tự động cài đặt vĩnh viễn, tạo biểu tượng (Icon) đẹp mắt trên Màn hình Desktop và Windows Start Menu.
                    </p>
                  </div>

                  <a
                    href={SMART_LISTENING_RESOURCES.exeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download="Cai_Dat_Smart_Listening_Pro.exe"
                    className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all hover:scale-105 shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Tải File .EXE (33.8 MB)
                  </a>
                </div>
              </div>

              {/* PHƯƠNG ÁN 3: BẢN ZIP TIÊU CHUẨN (KHÔNG MẬT KHẨU) */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2 hover:border-slate-700 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-bold text-[10px] uppercase tracking-wider">
                        Bản Chuẩn
                      </span>
                      <h4 className="text-xs font-bold text-slate-200">
                        Bản ZIP Tiêu Chuẩn (Smart_Listening_Pro.zip)
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Dung lượng: <b>27.0 MB</b> – Dành cho máy tính không bị chặn tải zip. Giải nén dùng ngay không cần nhập pass.
                    </p>
                  </div>

                  <a
                    href={SMART_LISTENING_RESOURCES.standardZipUrl || SMART_LISTENING_RESOURCES.fullZipUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download="Smart_Listening_Pro.zip"
                    className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer border border-slate-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải ZIP Thường (27 MB)
                  </a>
                </div>
              </div>
            </div>

            {/* HƯỚNG DẪN 3 BƯỚC SỬ DỤNG NHANH */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800 text-[11px]">
              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                <span className="font-bold text-emerald-400 block mb-1">Bước 1: Tải về máy tính</span>
                <span className="text-slate-300">Bấm nút <strong>"🚀 TẢI BẢN ZIP (PASS: 123)"</strong> ở trên để tải file nén tốc độ cao từ GitHub Releases.</span>
              </div>
              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                <span className="font-bold text-amber-400 block mb-1">Bước 2: Giải nén mật khẩu 123</span>
                <span className="text-slate-300">Nhấp chuột phải vào file ZIP ➔ Chọn <em>Extract Here</em> (hoặc Giải nén tại đây) ➔ Nhập mật khẩu: <strong className="text-amber-300 font-bold">123</strong>.</span>
              </div>
              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                <span className="font-bold text-cyan-400 block mb-1">Bước 3: Mở phần mềm</span>
                <span className="text-slate-300">Chạy file <code>Cai_Dat_Smart_Listening_Pro.exe</code> để cài tự động, hoặc mở trực tiếp <code>Smart Listening Pro.exe</code> để bắt đầu dùng ngay!</span>
              </div>
            </div>

            {/* 4 ĐẶC QUYỀN NỔI BẬT */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-slate-200 block">🎙️ Giọng Bản Ngữ Chuẩn</span>
                <span className="text-[11px] text-slate-400">Edge-TTS Anh - Mỹ, Anh - Anh</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-slate-200 block">👥 Đa Nhân Vật SGK</span>
                <span className="text-[11px] text-slate-400">Phân vai Nick & Mi, Tom & Mai</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-slate-200 block">🔔 Chuông Phòng Kiểm Tra</span>
                <span className="text-[11px] text-slate-400">Chèn chuông Ding, Bell chuẩn BGD</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-slate-200 block">⚡ Dùng Thử Miễn Phí</span>
                <span className="text-[11px] text-slate-400">5 lượt tạo bài nghe đầy đủ tính năng</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: BẢN QUYỀN & KÍCH HOẠT (CHUẨN FORM NHẬN DIỆN THẦY ĐINH VĂN THÀNH)   */}
        {/* ========================================================================= */}
        {activeTab === 'register' && (
          <div className="space-y-4 max-w-3xl mx-auto flex-1 overflow-y-auto pr-1 text-xs">
            {/* KHỐI 1: THÔNG TIN TÁC GIẢ & BẢN QUYỀN */}
            <div className="p-4 rounded-2xl bg-[#17143A] border-2 border-indigo-500/60 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-400 shrink-0 bg-indigo-950 flex items-center justify-center shadow-md">
                  <img
                    src="/dinhvanthanh.jpg"
                    alt="Tác giả Đinh Thành"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <Crown className="w-7 h-7 text-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold text-amber-300 uppercase tracking-wide">
                    TÁC GIẢ & BẢN QUYỀN: THẦY GIÁO ĐINH VĂN THÀNH
                  </h4>
                  <p className="text-xs text-slate-200">
                    • Hotline / Zalo: <strong>0915.213717</strong>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    • Phần mềm: <strong>SMART LISTENING PRO (TẠO BÀI NGHE SGK TIẾNG ANH)</strong>
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                <a
                  href={`https://zalo.me/${BRAND.phoneRaw}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                >
                  <MessageCircle className="w-4 h-4" /> Chat Zalo Thầy Thành
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText("0915213717");
                    alert("Đã sao chép SĐT Thầy Thành: 0915.213717");
                  }}
                  className="flex-1 sm:flex-none py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center justify-center gap-1 transition"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy SĐT: 0915.213717
                </button>
              </div>
            </div>

            {/* KHỐI 2: THÔNG TIN BẢN QUYỀN CỦA MÁY TÍNH */}
            {isProActivated ? (
              /* TRƯỜNG HỢP A: ĐÃ KÍCH HOẠT PRO THÀNH CÔNG */
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/80 to-[#022C22] border-2 border-emerald-500 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    BẢN QUYỀN CHÍNH THỨC - ĐÃ KÍCH HOẠT PRO THÀNH CÔNG
                  </span>
                  <span className="text-xs text-amber-300 font-mono font-bold">PRO EDITION</span>
                </div>

                <div className="p-4 rounded-xl bg-emerald-900/40 border border-emerald-400/40 space-y-1">
                  <span className="text-xs font-bold text-emerald-200 block">
                    ✨ TRẠNG THÁI SỬ DỤNG:
                  </span>
                  <div className="text-xl font-black text-amber-300">
                    BẢN QUYỀN HOẠT ĐỘNG KHÔNG GIỚI HẠN
                  </div>
                  <p className="text-[11px] text-emerald-200">
                    • Người dùng: <strong>{proTeacherName || 'Quý Thầy/Cô'}</strong> &nbsp;|&nbsp; • Mã máy: <strong className="font-mono text-cyan-300">{detectedMid}</strong>
                  </p>
                </div>

                {/* Hộp dán key gia hạn */}
                <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2">
                  <label className="text-[11px] text-slate-300 block font-bold">
                    🔑 Gia hạn bản quyền hoặc nhập mã kích hoạt mới:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inputKey}
                      onChange={(e) => setInputKey(e.target.value)}
                      placeholder="Dán mã kích hoạt tại đây (TTS-Y1-... hoặc TTS-LT-...)"
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400 uppercase"
                    />
                    <button
                      onClick={handleActivateKey}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 cursor-pointer"
                    >
                      ⚡ Cập nhật Key
                    </button>
                  </div>
                </div>

                {/* Nút đồng bộ Cloud */}
                <button
                  onClick={handleCloudSync}
                  disabled={isSyncingCloud}
                  className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'ĐANG KẾT NỐI VÀ ĐỒNG BỘ TỪ WEB CLOUD...' : '🔄 CẬP NHẬT / ĐỒNG BỘ BẢN QUYỀN TỪ WEB CLOUD (LÀM MỚI TỨC THÌ)'}</span>
                </button>
              </div>
            ) : (
              /* TRƯỜNG HỢP B: CHƯA KÍCH HOẠT HOẶC ĐANG DÙNG THỬ (5 LẦN) */
              <div className="p-5 rounded-2xl bg-slate-900 border-2 border-amber-500/50 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    🎁 CHẾ ĐỘ DÙNG THỬ TRỰC TUYẾN
                  </span>
                  <span className="text-xs text-amber-400 font-mono font-bold">5 LẦN MIỄN PHÍ / MÁY TÍNH</span>
                </div>

                {/* Hộp đếm lượt trải nghiệm 5 chấm */}
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-amber-200 block">
                      SỐ LƯỢT TẠO BÀI NGHE MIỄN PHÍ CÒN LẠI:
                    </span>
                    <div className="text-2xl font-black text-amber-300 mt-0.5">
                      CÒN {trialRemaining} / 5 LƯỢT
                    </div>
                  </div>
                  <div className="flex gap-1.5 text-lg">
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <span key={dot} className={dot <= trialRemaining ? 'text-amber-400' : 'text-slate-600'}>
                        ●
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mã máy tính nhận diện */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      MÃ MÁY TÍNH NHẬN DIỆN (HARDWARE CODE):
                    </span>
                    <span className="text-sm sm:text-base font-mono font-black text-cyan-300">
                      {detectedMid}
                    </span>
                  </div>
                  <button
                    onClick={copyMachineIdToClipboard}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedMid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMid ? 'Đã chép' : 'Sao chép mã'}</span>
                  </button>
                </div>

                {/* Ô DÁN MÃ KÍCH HOẠT PRO TRỰC TIẾP */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <label className="text-xs font-bold text-slate-300 block flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-400" />
                    ĐÃ CÓ MÃ BẢN QUYỀN TỪ THẦY THÀNH? DÁN VÀO ĐÂY ĐỂ MỞ KHÓA PRO:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inputKey}
                      onChange={(e) => setInputKey(e.target.value)}
                      placeholder="Dán mã kích hoạt (Ví dụ: TTS-Y1-... hoặc TTS-LT-...)"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400 uppercase"
                    />
                    <button
                      onClick={handleActivateKey}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer shadow-md transition-all hover:scale-[1.02]"
                    >
                      ⚡ Kích Hoạt Pro
                    </button>
                  </div>

                  {verifyResult && (
                    <div className={`mt-2 p-2.5 rounded-xl text-xs font-medium ${
                      verifyResult.isValid ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {verifyResult.message}
                    </div>
                  )}
                </div>

                {/* NÚT ĐỒNG BỘ BẢN QUYỀN TỪ WEB CLOUD */}
                <button
                  onClick={handleCloudSync}
                  disabled={isSyncingCloud}
                  className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'ĐANG KẾT NỐI VÀ ĐỒNG BỘ TỪ WEB CLOUD...' : '🔄 CẬP NHẬT / ĐỒNG BỘ BẢN QUYỀN TỪ WEB CLOUD (LÀM MỚI TỨC THÌ)'}</span>
                </button>

                {/* CHÍNH SÁCH BẢN QUYỀN ƯU ĐÃI SƯ PHẠM (TUYỆT ĐỐI KHÔNG HIỂN THỊ GIÁ TIỀN CỐ ĐỊNH) */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/60 border border-cyan-500/40 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          👑 CHÍNH SÁCH BẢN QUYỀN
                        </span>
                        <span className="text-[10px] text-amber-400 font-semibold">Ưu Đãi Sư Phạm</span>
                      </div>
                      <h4 className="text-sm font-black text-white mt-1">
                        Báo Giá Ưu Đãi & Hỗ Trợ Kỹ Thuật Trọn Gói
                      </h4>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-xs font-bold text-cyan-400">
                        Liên Hệ Zalo Thầy Thành: {BRAND.phone}
                      </div>
                      <p className="text-[10px] text-slate-400">Tùy chọn: Gói 1 Năm • Gói 2 Năm • VIP Trọn Đời</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span><strong>Trợ giá giáo dục:</strong> Chi phí hỗ trợ giáo viên tối ưu, hỗ trợ cài đặt tận tình trực tiếp qua Zalo.</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span><strong>Tạo bài nghe SGK tiếng Anh:</strong> Giọng đọc Anh - Mỹ tự nhiên chuẩn bản xứ, xuất file MP3 không giới hạn số từ.</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span><strong>Cài đặt UltraViewer miễn phí:</strong> Hỗ trợ cài trọn gói từ xa, bảo hành hỗ trợ 24/7.</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span><strong>Cập nhật dài lâu:</strong> Miễn phí cập nhật giọng đọc và thuật toán AI tổng hợp âm thanh mới nhất.</span>
                    </div>
                  </div>

                  {/* Nút bấm liên hệ Zalo báo giá */}
                  <a
                    href={`https://zalo.me/${BRAND.phoneRaw}?text=${encodeURIComponent(
                      `Chào Thầy Thành, tôi muốn nhận tư vấn và hỗ trợ cài đặt & đồng hành sư phạm phần mềm Smart Listening Pro. Mã máy của tôi: ${detectedMid}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition active:scale-[0.98] cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-amber-300" />
                    Nhắn Tin Zalo Nhận Báo Giá Chi Tiết ({BRAND.phone})
                  </a>
                </div>

                {/* FORM ĐĂNG KÝ BẢN QUYỀN GỬI CLOUD */}
                {regSuccess ? (
                  <div className="p-5 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-center space-y-2.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-emerald-300 uppercase">
                      ĐÃ GỬI THÔNG TIN ĐĂNG KÝ LÊN WEB CLOUD THẦY THÀNH!
                    </h4>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      Hệ thống đã ghi nhận mã máy <b className="text-cyan-300 font-mono">{regMid}</b> của Thầy/Cô. Thầy Thành sẽ kiểm tra và cấp mã kích hoạt trong ít phút.
                    </p>

                    <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                      <a
                        href={`https://zalo.me/${BRAND.phoneRaw}?text=${encodeURIComponent(
                          `Chào Thầy Thành, tôi vừa đăng ký bản quyền Smart Listening Pro trên Web cho máy ${regMid}. Tôi gửi ảnh bill chuyển khoản nhờ Thầy duyệt kích hoạt giúp nhé!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Mở Zalo Nhận Key ({BRAND.phone})
                      </a>
                      <button
                        onClick={() => setRegSuccess(false)}
                        className="py-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
                      >
                        Đăng ký máy khác
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRegister} className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                    <h5 className="text-xs font-bold text-amber-300 uppercase tracking-wide">
                      📝 ĐĂNG KÝ BẢN QUYỀN PRO - GỬI LÊN WEB CLOUD ADMIN TỨC THÌ:
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          Mã Máy Tính (Machine ID) *
                        </label>
                        <input
                          type="text"
                          required
                          value={regMid}
                          onChange={(e) => setRegMid(e.target.value)}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 font-mono text-xs text-cyan-300 focus:outline-none focus:border-blue-500 uppercase"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          Họ và Tên Thầy/Cô *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ví dụ: Thầy Nguyễn Văn A"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          Số Điện Thoại Zalo *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="Ví dụ: 0915..."
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          Gói Đăng Ký
                        </label>
                        <select
                          value={regPackage}
                          onChange={(e) => setRegPackage(e.target.value as any)}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-300 focus:outline-none focus:border-blue-500"
                        >
                          <option value="LIFETIME">👑 Gói Bản Quyền VIP Trọn Đời (Khuyên Dùng)</option>
                          <option value="1YEAR">Gói Bản Quyền 1 Năm (365 ngày)</option>
                          <option value="2YEAR">Gói Bản Quyền 2 Năm</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        Trường / Đơn Vị Công Tác
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Trường THCS..."
                        value={regSchool}
                        onChange={(e) => setRegSchool(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={regLoading}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {regLoading ? 'Đang gửi thông tin lên Cloud...' : 'GỬI ĐĂNG KÝ BẢN QUYỀN LÊN WEB CLOUD (TỨC THÌ)'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* FOOTER ACTIONS */}
                <ModalSafeFooter onClose={() => { stopPlayback(); onClose(); }} />
</div>
          <TrialRegisterModal isOpen={showTrialRegister} onClose={() => setShowTrialRegister(false)} initialAppId="smart-listening" initialAppName="Smart Listening Pro" />
</div>
  );
};
