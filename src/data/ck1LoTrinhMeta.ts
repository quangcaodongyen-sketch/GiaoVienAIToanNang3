// Siêu dữ liệu sư phạm cho Lộ trình ôn cuối HK1 (Global Success 6–9)
// Tỉ trọng chuẩn: 75% Trọng tâm Unit 4–6 / 25% Ôn lại Unit 1–3
import { lyThuyetCua } from './lyThuyet';
import vocabularyService from '../services/vocabularyService';
import type { BuocId, Muc } from '../services/loTrinh';

export interface TaskCardMeta {
  mucTieu: string;
  canLam: string;
  goiY: string;
  datKhi: string;
}

export interface Ck1FocusSummary {
  grade: number;
  trongTamU46: {
    units: string;
    tuVung: string;
    nguPhap: string;
    phatAm: string;
  };
  onLaiU13: {
    units: string;
    tuVung: string;
    nguPhap: string;
    phatAm: string;
  };
}

export const CK1_FOCUS_BY_GRADE: Record<number, Ck1FocusSummary> = {
  6: {
    grade: 6,
    trongTamU46: {
      units: 'Unit 4: My Neighbourhood • Unit 5: Natural Wonders • Unit 6: Our Tet Holiday',
      tuVung: 'Địa điểm khu phố & chỉ đường (bakery, square, turning left); kỳ quan thiên nhiên & đồ mang đi (cave, waterfall, compass, sun cream); phong tục ngày Tết (peach blossoms, lucky money, wish).',
      nguPhap: 'So sánh hơn của tính từ (adj-er / more + adj + than); Danh từ đếm được & không đếm được (How many/much, a few/a little); must/mustn’t (bắt buộc/cấm); should/shouldn’t; some/any.',
      phatAm: 'Unit 4: /ɪ/ – /iː/ (busy – cheap); Unit 5: /t/ – /d/ (desert – mountain); Unit 6: /s/ – /ʃ/ (spring – wish, sugar).',
    },
    onLaiU13: {
      units: 'Unit 1: My New School • Unit 2: My House • Unit 3: My Friends',
      tuVung: 'Đồ dùng học tập & môn học; phòng và đồ đạc trong nhà; ngoại hình và tính cách bạn bè.',
      nguPhap: 'Thì Hiện tại đơn & trạng từ tần suất (always, usually, never); Sở hữu cách (’s) & giới từ chỉ nơi chốn; Thì Hiện tại tiếp diễn (now, at the moment, Look!).',
      phatAm: 'Unit 1: /ɑː/ – /ʌ/; Unit 2: đuôi -s/-es (/s/, /z/, /ɪz/); Unit 3: /b/ – /p/.',
    },
  },
  7: {
    grade: 7,
    trongTamU46: {
      units: 'Unit 4: Music and Arts • Unit 5: Food and Drink • Unit 6: A Visit to a School',
      tuVung: 'Nghệ thuật & nhạc cụ (water puppet, gallery, composer); món ăn & nguyên liệu (omelette, lemonade, stew, tablespoon); cơ sở vật chất trường học (lab, gym, library).',
      nguPhap: 'So sánh like, different from, (not) as … as; Lượng từ some, any, a lot of, lots of, How many/How much; Giới từ thời gian và nơi chốn (at, on, in).',
      phatAm: 'Unit 4: /ʃ/ – /ʒ/ (musician – treasure); Unit 5: /ɒ/ – /ɔː/ (hot – sauce); Unit 6: /tʃ/ – /dʒ/ (child – village).',
    },
    onLaiU13: {
      units: 'Unit 1: Hobbies • Unit 2: Healthy Living • Unit 3: Community Service',
      tuVung: 'Sở thích (gardening, making models); sức khỏe (acne, sunburn, vitamins); tình nguyện cộng đồng (donate, nursing home).',
      nguPhap: 'Thì Hiện tại đơn & động từ thích/ghét + V-ing; Câu đơn (Simple sentences); Thì Quá khứ đơn (V-ed / V2, didn’t + V).',
      phatAm: 'Unit 1: /ə/ – /ɜː/; Unit 2: /f/ – /v/; Unit 3: đuôi -ed (/t/, /d/, /ɪd/).',
    },
  },
  8: {
    grade: 8,
    trongTamU46: {
      units: 'Unit 4: Ethnic Groups • Unit 5: Our Customs & Traditions • Unit 6: Lifestyles',
      tuVung: '54 dân tộc, nhà sàn, ruộng bậc thang, thổ cẩm (stilt house, terraced fields, brocade); phong tục & phép lịch sự bàn ăn (table manners, worship ancestors); lối sống (nomadic, ger, online learning).',
      nguPhap: 'Câu hỏi Yes/No & Wh-questions; Danh từ đếm được/không đếm được; Mạo từ a, an, the, Ø (zero article trước ngày lễ, bữa ăn); Thì Tương lai đơn & Câu điều kiện loại 1 (If / Unless).',
      phatAm: 'Unit 4: /k/ – /g/ (costume – gong); Unit 5: /n/ – /ŋ/ (lantern – offering); Unit 6: /br/ – /pr/ (breakfast – prepare).',
    },
    onLaiU13: {
      units: 'Unit 1: Leisure Time • Unit 2: Life in the Countryside • Unit 3: Teenagers',
      tuVung: 'Giải trí & DIY (origami, craft kit); nông thôn & mùa gặt (combine harvester, hospitality); áp lực tuổi teen & CLB (peer pressure, forum).',
      nguPhap: 'Động từ thích/ghét + V-ing / to V; So sánh hơn của trạng từ (faster, more carefully); Câu ghép & liên từ (therefore, however, otherwise).',
      phatAm: 'Unit 1: /ʊ/ – /uː/; Unit 2: /ə/ – /ɪ/; Unit 3: /ʊə/ – /ɔɪ/.',
    },
  },
  9: {
    grade: 9,
    trongTamU46: {
      units: 'Unit 4: Remembering the Past • Unit 5: Our Experiences • Unit 6: Vietnamese Lifestyles',
      tuVung: 'Di sản & ký ức xưa (heritage, communal house, barefoot); trải nghiệm thực tế (eco-tour, snorkelling, exhilarating); gia đình xưa và nay (extended/nuclear family, rote learning, privacy).',
      nguPhap: 'Thì Quá khứ tiếp diễn & wish + Quá khứ đơn, used to + V; Thì Hiện tại hoàn thành (ever, never, since, for, yet); Động từ theo sau bởi to V hoặc V-ing.',
      phatAm: 'Unit 4: /m/ – /l/; Unit 5: /j/ – /w/; Unit 6: /fl/ – /fr/.',
    },
    onLaiU13: {
      units: 'Unit 1: Local Community • Unit 2: City Life • Unit 3: Healthy Living for Teens',
      tuVung: 'Làng nghề & cộng đồng (artisan, suburbs); đô thị (traffic congestion, metro); cân bằng cuộc sống tuổi teen (deadline, counsellor).',
      nguPhap: 'Từ để hỏi + to V & cụm động từ; So sánh kép (The + hơn…, the + hơn…); Động từ khuyết thiếu trong ĐK1 (should/can/must/might).',
      phatAm: 'Unit 1: /æ/ – /ɑː/ – /e/; Unit 2: /aʊ/ – /əʊ/ – /eə/; Unit 3: /h/ – /r/.',
    },
  },
};

export interface ScheduleDay {
  ngay: string;
  noiDung: string;
  loai: 'trongTam' | 'onLai' | 'tongHop';
}

export function goiYLichOnCk1(soNgay: number, grade: number): ScheduleDay[] {
  const hasSpeaking = grade === 6 || grade === 8;
  const speakNote = hasSpeaking ? ' + 10 phút Ôn Nói CK1' : '';
  if (soNgay <= 8) {
    return [
      { ngay: 'Ngày 1–2', noiDung: `Trọng tâm Unit 4 (Lý thuyết, Từ vựng, Bài 15 phút)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 3', noiDung: 'Xen kẽ Ôn lại nhanh Unit 1 & Unit 2 (Lý thuyết trọng tâm)', loai: 'onLai' },
      { ngay: 'Ngày 4–5', noiDung: `Trọng tâm Unit 5 & Unit 6 (Lý thuyết, Từ vựng, Bài 15 phút)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 6', noiDung: 'Xen kẽ Ôn lại Unit 3 (Lý thuyết) + rà lại lỗi sai', loai: 'onLai' },
      { ngay: 'Ngày 7–8', noiDung: `Làm Đề tổng hợp CK1 (75% Unit 4–6)${hasSpeaking ? ' + Kiểm tra Nói thử' : ''}`, loai: 'tongHop' },
    ];
  }
  if (soNgay <= 10) {
    return [
      { ngay: 'Ngày 1–2', noiDung: `Trọng tâm Unit 4 (Lý thuyết, Từ vựng, Bài tập SGK, 15 phút)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 3', noiDung: 'Xen kẽ Ôn lại Unit 1 & Unit 2 (Lý thuyết trọng tâm)', loai: 'onLai' },
      { ngay: 'Ngày 4–5', noiDung: `Trọng tâm Unit 5 (Lý thuyết, Từ vựng, Bài tập SGK, 15 phút)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 6–7', noiDung: 'Trọng tâm Unit 6 (đủ 4 phần) + Xen kẽ Ôn lại Unit 3', loai: 'trongTam' },
      { ngay: 'Ngày 8–10', noiDung: `Làm 2 Đề tổng hợp CK1 khác nhau${hasSpeaking ? ' + thi thử tab Kiểm tra Nói' : ''}`, loai: 'tongHop' },
    ];
  }
  if (soNgay <= 12) {
    return [
      { ngay: 'Ngày 1–3', noiDung: `Trọng tâm Unit 4 (đủ 5 phần gồm Nghe)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 4', noiDung: 'Xen kẽ Ôn lại Unit 1 & Unit 2 (Lý thuyết + Từ vựng)', loai: 'onLai' },
      { ngay: 'Ngày 5–7', noiDung: `Trọng tâm Unit 5 & Unit 6 (đủ 5 phần)${speakNote}`, loai: 'trongTam' },
      { ngay: 'Ngày 8', noiDung: 'Xen kẽ Ôn lại Unit 3 (Lý thuyết + Bài 15 phút)', loai: 'onLai' },
      { ngay: 'Ngày 9–12', noiDung: `Làm 2 Đề tổng hợp CK1 + chữa lỗi sai${hasSpeaking ? ' + Kiểm tra Nói đạt ≥ 1,5/2' : ''}`, loai: 'tongHop' },
    ];
  }
  return [
    { ngay: 'Ngày 1–3', noiDung: `Trọng tâm Unit 4 (đủ 6 phần: Lý thuyết → Từ vựng → Nói → SGK → Nghe → 15p)${speakNote}`, loai: 'trongTam' },
    { ngay: 'Ngày 4', noiDung: 'Xen kẽ Ôn lại Unit 1 (Lý thuyết + Bài 15 phút)', loai: 'onLai' },
    { ngay: 'Ngày 5–7', noiDung: `Trọng tâm Unit 5 (đủ 6 phần)${speakNote}`, loai: 'trongTam' },
    { ngay: 'Ngày 8', noiDung: 'Xen kẽ Ôn lại Unit 2 (Lý thuyết + Bài 15 phút)', loai: 'onLai' },
    { ngay: 'Ngày 9–11', noiDung: `Trọng tâm Unit 6 (đủ 6 phần) + Ôn lại Unit 3 xen kẽ${speakNote}`, loai: 'trongTam' },
    { ngay: 'Ngày 12–15', noiDung: `Làm 3 Đề tổng hợp CK1 khác nhau${hasSpeaking ? ' + Kiểm tra Nói CK1 ≥ 1,5/2' : ''}`, loai: 'tongHop' },
  ];
}

const UNIT_TIP: Record<string, string> = {
  '6_1': 'Chia động từ Hiện tại đơn thêm -s/-es với he/she/it; đứng sau doesn’t dùng V nguyên thể.',
  '6_2': 'Sở hữu cách số ít + ’s (Lan’s), số nhiều có s + ’ (parents’). Nhớ between A and B.',
  '6_3': 'Look!, Listen!, now → dùng am/is/are + V-ing. Phân biệt look like (ngoại hình) và be like (tính cách).',
  '6_4': 'Tính từ ngắn thêm -er + than; tính từ dài dùng more + adj + than. Cấm viết "more taller".',
  '6_5': 'Danh từ không đếm được (water, time) dùng How much / a little; sau must/mustn’t là V nguyên thể.',
  '6_6': 'should/shouldn’t + V nguyên thể; dùng some cho câu khẳng định và lời mời, any cho phủ định/hỏi.',
  '7_1': 'Sau enjoy, love, fancy, hate dùng V-ing; lịch trình cố định dùng Hiện tại đơn.',
  '7_2': 'Câu đơn chỉ gồm 1 chủ ngữ + 1 cụm vị ngữ chính (không nối bằng dấu phẩy + so/but).',
  '7_3': 'Yesterday, last..., ago → Quá khứ đơn. Sau didn’t và Did dùng động từ nguyên thể.',
  '7_4': 'So sánh không bằng: not as + adj + as; khác với: different from; giống như: the same as / like.',
  '7_5': 'How many + N số nhiều; How much + N không đếm được; some (khẳng định/mời), any (phủ định/hỏi).',
  '7_6': 'Thời gian: at + giờ, on + ngày/thứ, in + tháng/năm. Nơi chốn: at school gate, on the wall, in Ha Noi.',
  '8_1': 'adore, enjoy, fancy, detest, don’t mind + V-ing; prefer V1-ing to V2-ing.',
  '8_2': 'Trạng từ -ly thêm more (more carefully); fast, hard, early, late thêm -er; well → better.',
  '8_3': 'Trước therefore, however, otherwise dùng dấu chấm phẩy (;), sau chúng có dấu phẩy (,).',
  '8_4': 'Wh- + trợ động từ + S + V; chú ý danh từ không đếm được (information, water) dùng much/a little.',
  '8_5': 'Không dùng mạo từ trước tên dịp lễ (on Tet holiday), bữa ăn nói chung, thứ số nhiều (on Sundays).',
  '8_6': 'Mệnh đề If/Unless của ĐK1 luôn chia Hiện tại đơn, tuyệt đối không dùng will trong mệnh đề If.',
  '9_1': 'Wh- + to V (what/where/how + to V), không dùng why + to V. Nhớ hand down, look around.',
  '9_2': 'So sánh kép: The + so sánh hơn + S + V, the + so sánh hơn + S + V.',
  '9_3': 'Trong ĐK1 thay will bằng should (khuyên), must (bắt buộc), can (có thể), might (khả năng).',
  '9_4': 'While + Quá khứ tiếp diễn; wish + Quá khứ đơn (be dùng were); didn’t use to + V (bỏ d).',
  '9_5': 'since + mốc thời gian (2020), for + khoảng thời gian (3 years), yet ở cuối câu phủ định/hỏi.',
  '9_6': 'want, decide, plan, promise + to V; enjoy, avoid, mind, finish, suggest + V-ing.',
};

const PRONUNCIATION_TIP: Record<string, string> = {
  '6_1': 'Đọc rõ âm dài /ɑː/ (smart, art) và âm ngắn /ʌ/ (lunch, study).',
  '6_2': 'Phân biệt đuôi -s/-es: /s/ (lamps), /z/ (tables), /ɪz/ (dishes).',
  '6_3': 'Bật hơi rõ âm /p/ (picnic) khác âm hữu thanh /b/ (biscuit).',
  '6_4': 'Phân biệt âm ngắn /ɪ/ (busy, village) và âm dài /iː/ (cheap, peaceful).',
  '6_5': 'Bật rõ âm đầu/cuối /t/ (torch, forest) và /d/ (desert, island).',
  '6_6': 'Phân biệt /s/ (spring, blossom) và âm cong lưỡi /ʃ/ (wish, sugar).',
  '7_1': 'Phân biệt /ə/ (colour, doctor) và /ɜː/ (bird, prefer).',
  '7_2': 'Phân biệt /f/ (flu, enough) và /v/ (vitamin, provide).',
  '7_3': 'Đuôi -ed: /ɪd/ sau t/d (planted), /t/ sau âm vô thanh (washed), /d/ còn lại (lived).',
  '7_4': 'Phân biệt /ʃ/ (musician, exhibition) và /ʒ/ (treasure, television).',
  '7_5': 'Phân biệt /ɒ/ (hot, bottle) và /ɔː/ (sauce, pork).',
  '7_6': 'Phân biệt /tʃ/ (child, kitchen) và /dʒ/ (village, generous).',
  '8_1': 'Phân biệt âm ngắn /ʊ/ (cook, wood) và âm dài /uː/ (food, juice).',
  '8_2': 'Phân biệt /ə/ ở âm không nhấn (collect, famous) và /ɪ/ (village, guitar).',
  '8_3': 'Phân biệt /ʊə/ (tourist, sure) và /ɔɪ/ (voice, choice).',
  '8_4': 'Phân biệt âm bật /k/ (costume, music) và /g/ (gong, gather).',
  '8_5': 'Phân biệt /n/ (lantern, thunder) và âm mũi cuối /ŋ/ (offering, young).',
  '8_6': 'Đọc liền cụm phụ âm đầu /br/ (breakfast, brilliant) và /pr/ (prepare, proud).',
  '9_1': 'Phân biệt /æ/ (hand, thanks), /ɑː/ (calm, craft) và /e/ (pen).',
  '9_2': 'Phân biệt /aʊ/ (crowded, town), /əʊ/ (road, slow) và /eə/ (chair).',
  '9_3': 'Lưu ý âm câm: /h/ trong honest, hour và /w/ trong wrist.',
  '9_4': 'Phân biệt /m/ (memory, family) và /l/ (lifestyle, collect).',
  '9_5': 'Phân biệt /j/ (yesterday, university) và /w/ (wildlife, world).',
  '9_6': 'Đọc rõ cụm /fl/ (flexible, fluent) và /fr/ (freedom, fresh).',
};

export function getCk1TaskMeta(
  grade: number,
  unit: number,
  buoc: BuocId | 'de' | 'noiCk1',
  muc: Muc
): TaskCardMeta {
  const datPct = muc.id === 5 ? 70 : Math.max(75, Math.round((muc.diem / 10) * 100));

  if (buoc === 'de') {
    return {
      mucTieu: `Làm đề thi thử Cuối kì I Tiếng Anh ${grade} (75% Unit 4–6, 25% Unit 1–3)`,
      canLam: `${muc.soDe} đề (mỗi đề 36 câu, khoảng 45–60 phút)`,
      goiY: 'Làm phần Nghe và Đọc hiểu trước khi chuyển sang Viết; soát lại các câu so sánh/mạo từ/điều kiện ở Unit 4–6. Mỗi lần làm lại hoặc bấm "Sinh đề mới" máy tránh lặp 30 lần gần nhất.',
      datKhi: `đạt ≥ ${muc.diem.toLocaleString('vi-VN')} điểm (${muc.id === 5 ? '≥ 70% câu cơ bản' : `≥ ${datPct}%`})`,
    };
  }

  if (buoc === 'noiCk1') {
    return {
      mucTieu: `Nói trôi chảy 2 đề thi Nói CK1 lớp ${grade} theo Phụ lục 2`,
      canLam: '4 bước mỗi đề (10 phút/ngày: 3p nghe đọc theo, 4p đọc gợi ý, 3p tự nói)',
      goiY: 'Dùng công thức "Trả lời + 1 chi tiết + because…". Bí từ thì dùng "Let me think…" / "Well,…". Cuối tuần làm tab Kiểm tra nói.',
      datKhi: 'hoàn thành 8/8 bước ôn và thi thử đạt ≥ 1,5/2 điểm',
    };
  }

  const ly = lyThuyetCua(grade, unit);
  const topicText = ly.map(x => x.ten.replace(/\s*\([^)]*\)/g, '')).join(' & ') || `Ngữ pháp Unit ${unit}`;
  const unitInfo = vocabularyService.getUnitsByGrade(grade).find(x => x.unitNumber === unit);
  const unitTitle = (unitInfo?.title || `Unit ${unit}`).replace(/^Unit \d+:\s*/, '');
  const wordCount = unitInfo?.wordCount || 18;
  const key = `${grade}_${unit}`;
  const tip = UNIT_TIP[key] || 'Đọc kỹ dấu hiệu nhận biết thì và loại từ trước khi chọn đáp án.';
  const pronTip = PRONUNCIATION_TIP[key] || 'Nghe mẫu 0.85x và lặp lại từng từ rõ âm cuối.';

  switch (buoc) {
    case 'lyThuyet':
      return {
        mucTieu: `Nắm chắc ${topicText} – Unit ${unit} (${unitTitle})`,
        canLam: `${Math.max(1, ly.length) * 5} câu kiểm tra nhanh, khoảng 8–10 phút`,
        goiY: tip,
        datKhi: `đúng ≥ ${muc.lyThuyet}/5 câu mỗi chủ điểm (${muc.id === 5 ? '≥ 70% câu nền' : '≥ 80%'})`,
      };
    case 'tuVung':
      return {
        mucTieu: `Thuộc nghĩa và phát âm từ vựng Unit ${unit}: ${unitTitle}`,
        canLam: `${wordCount} từ vựng (nghe đọc + trắc nghiệm), khoảng 10–12 phút`,
        goiY: `Chia nhóm 5–6 từ theo chủ đề Unit ${unit}; bấm loa nghe và đọc thành tiếng để nhớ mặt chữ.`,
        datKhi: `đúng ≥ ${muc.tuVung * 10}% số từ`,
      };
    case 'noi':
      return {
        mucTieu: `Phát âm chuẩn từ khóa và mẫu câu Unit ${unit} (${unitTitle})`,
        canLam: 'Đọc qua micro khoảng 8–10 phút',
        goiY: pronTip,
        datKhi: `đọc đúng ≥ ${muc.noi * 10}% số từ`,
      };
    case 'baiTap':
      return {
        mucTieu: `Vận dụng từ vựng & ngữ pháp Unit ${unit} vào 7 phần bài tập SGK`,
        canLam: `${muc.baiTap} phần (${muc.baiTap * 5} câu, khoảng ${muc.baiTap * 4}–${muc.baiTap * 5} phút)`,
        goiY: `${tip} Làm từng phần Getting Started / A Closer Look 1–2 / Skills.`,
        datKhi: `${muc.baiTap} phần đạt ≥ ${muc.diem.toLocaleString('vi-VN')} điểm (${muc.id === 5 ? '≥ 70%' : '≥ 80%'})`,
      };
    case 'nghe':
      return {
        mucTieu: `Nghe hiểu hội thoại chủ điểm Unit ${unit} (${unitTitle})`,
        canLam: '5 câu nghe hiểu (audio + lời thoại), khoảng 6–8 phút',
        goiY: 'Đọc trước 5 câu hỏi và gạch từ khóa (ai, ở đâu, làm gì, khi nào) trước khi bấm phát audio.',
        datKhi: `đạt ≥ ${muc.nghe} điểm (${Math.round((muc.nghe / 10) * 5)}/5 câu)`,
      };
    case 'bai15':
      return {
        mucTieu: `Tổng kiểm tra kiến thức Unit ${unit} (${unitTitle}) qua đề 15 phút`,
        canLam: '20 câu trắc nghiệm (10–15 phút)',
        goiY: `${tip} Làm lần 2 có thể bấm "Bốc ngẫu nhiên" để gặp mã đề ít trùng nhất trong 30 lần gần đây.`,
        datKhi: `đạt ≥ ${muc.diem.toLocaleString('vi-VN')} điểm (${muc.id === 5 ? '≥ 70% mức cơ bản' : `≥ ${datPct}%`})`,
      };
  }
}
