/**
 * BỘ XUẤT TỆP WORD (.DOCX) CHUẨN MẪU CHO ĐỀ KIỂM TRA 15 PHÚT TIẾNG ANH THCS
 * Chuẩn hóa 100% theo mẫu quiz_15m_builder.py:
 * - Trang 1: Đề 20 câu vừa khít 1 mặt giấy A4 (Times New Roman 10.5pt, lề hẹp 16pt/34pt)
 * - Trang 2: Phiếu trả lời trắc nghiệm 20 câu chuẩn sạch (đã bỏ chữ 8C)
 * - Trang 3: Bảng đáp án rút gọn (đỏ đậm, chấm nhanh trong vài giây)
 * - Hỗ trợ xuất từng mã đề (3 trang hoặc 2 trang không đáp án) & trọn bộ 50 mã đề/Unit!
 * Tác giả: Thầy giáo Đinh Văn Thành (Hotline/Zalo: 0915.213717)
 */

import { Quiz15mExamModel, Quiz15mQuestion } from './quiz15mDataService';

const ANSWER_SHEET_URL = '/app-15p-tienganh/phieu_trac_nghiem_20_cau.png';
let cachedAnswerSheetBytes: Uint8Array | null = null;

async function fetchAnswerSheetPng(): Promise<Uint8Array> {
  if (cachedAnswerSheetBytes) return cachedAnswerSheetBytes;
  const res = await fetch(ANSWER_SHEET_URL);
  if (!res.ok) {
    throw new Error(`Không thể tải ảnh phiếu trả lời trắc nghiệm (HTTP ${res.status})`);
  }
  const buf = await res.arrayBuffer();
  cachedAnswerSheetBytes = new Uint8Array(buf);
  return cachedAnswerSheetBytes;
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// =========================================================================
// PKZIP (STORE MODE) + CRC32 THUẦN TYPESCRIPT (KHÔNG PHỤ THUỘC THƯ VIỆN NGOÀI)
// =========================================================================
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZipStoreBlob(entries: ZipEntry[], mimeType: string): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);
    const size = data.length;

    // Local File Header (30 bytes + name)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true);
    lhv.setUint16(4, 20, true);          // version needed
    lhv.setUint16(6, 0x0800, true);      // UTF-8 flag
    lhv.setUint16(8, 0, true);           // method: STORE
    lhv.setUint16(10, dosTime, true);
    lhv.setUint16(12, dosDate, true);
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, size, true);
    lhv.setUint32(22, size, true);
    lhv.setUint16(26, nameBytes.length, true);
    lhv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, data);

    // Central Directory Header (46 bytes + name)
    const ch = new Uint8Array(46 + nameBytes.length);
    const chv = new DataView(ch.buffer);
    chv.setUint32(0, 0x02014b50, true);
    chv.setUint16(4, 20, true);          // version made by
    chv.setUint16(6, 20, true);          // version needed
    chv.setUint16(8, 0x0800, true);      // UTF-8 flag
    chv.setUint16(10, 0, true);          // method: STORE
    chv.setUint16(12, dosTime, true);
    chv.setUint16(14, dosDate, true);
    chv.setUint32(16, crc, true);
    chv.setUint32(20, size, true);
    chv.setUint32(24, size, true);
    chv.setUint16(28, nameBytes.length, true);
    chv.setUint16(30, 0, true);
    chv.setUint16(32, 0, true);
    chv.setUint16(34, 0, true);
    chv.setUint16(36, 0, true);
    chv.setUint32(38, 0, true);
    chv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    centralParts.push(ch);
    offset += lh.length + data.length;
  }

  let centralSize = 0;
  for (const c of centralParts) centralSize += c.length;

  // End of Central Directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: mimeType });
}

// =========================================================================
// WORDPROCESSINGML STATIC FILES (CHUẨN MICROSOFT WORD & PYTHON-DOCX)
// =========================================================================
const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/webSettings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.webSettings+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

function buildDocumentRelsXml(includeImage: boolean): string {
  const imgRel = includeImage
    ? `\n  <Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/webSettings" Target="webSettings.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>${imgRel}
</Relationships>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
        <w:lang w:val="en-US" w:eastAsia="vi-VN" w:bidi="ar-SA"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="0" w:line="240" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="table" w:default="1" w:styleId="TableNormal">
    <w:name w:val="Normal Table"/>
    <w:uiPriority w:val="99"/>
    <w:semiHidden/>
    <w:unhideWhenUsed/>
    <w:tblPr>
      <w:tblInd w:w="0" w:type="dxa"/>
      <w:tblCellMar>
        <w:top w:w="0" w:type="dxa"/>
        <w:left w:w="108" w:type="dxa"/>
        <w:bottom w:w="0" w:type="dxa"/>
        <w:right w:w="108" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
  </w:style>
</w:styles>`;

const SETTINGS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:zoom w:percent="100"/>
  <w:defaultTabStop w:val="720"/>
  <w:characterSpacingControl w:val="doNotCompress"/>
  <w:compat>
    <w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>
  </w:compat>
</w:settings>`;

const WEB_SETTINGS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:webSettings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:allowPNG/>
  <w:doNotSaveAsSingleFile/>
</w:webSettings>`;

const FONT_TABLE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:font w:name="Times New Roman">
    <w:charset w:val="00"/>
    <w:family w:val="roman"/>
    <w:pitch w:val="variable"/>
  </w:font>
</w:fonts>`;

const CORE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Bài Kiểm Tra 15 Phút Tiếng Anh THCS (Global Success)</dc:title>
  <dc:creator>Thầy giáo Đinh Văn Thành - dekiemtraso.com</dc:creator>
  <cp:revision>1</cp:revision>
</cp:coreProperties>`;

const APP_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>dekiemtraso.com - GiaoVienAI</Application>
  <AppVersion>16.0000</AppVersion>
</Properties>`;

// =========================================================================
// BUILDERS CHO TỪNG THÀNH PHẦN TRANG IN (BÁM SÁT QUIZ_15M_BUILDER.PY)
// =========================================================================

function runXml(
  text: string,
  opts: {
    bold?: boolean;
    italic?: boolean;
    sizePt?: number;
    colorHex?: string;
    preserveSpace?: boolean;
  } = {}
): string {
  const sz = Math.round((opts.sizePt ?? 10.5) * 2);
  const bTag = opts.bold === true ? '<w:b/>' : opts.bold === false ? '<w:b w:val="0"/>' : '';
  const iTag = opts.italic === true ? '<w:i/>' : opts.italic === false ? '<w:i w:val="0"/>' : '';
  const cTag = opts.colorHex ? `<w:color w:val="${opts.colorHex}"/>` : '';
  const spaceAttr = opts.preserveSpace || /^\s|\s$/.test(text) ? ' xml:space="preserve"' : '';
  return `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bTag}${iTag}${cTag}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t${spaceAttr}>${escapeXml(text)}</w:t></w:r>`;
}

function compactPageBreakXml(): string {
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:br w:type="page"/></w:r></w:p>`;
}

function splitPartHeader(fullHeader: string, fallbackBold: string, fallbackDesc: string): [string, string] {
  const idx = fullHeader.indexOf('. ');
  if (idx !== -1) {
    return [fullHeader.slice(0, idx + 2), fullHeader.slice(idx + 2)];
  }
  return [fallbackBold, fallbackDesc];
}

function renderQuestionBlockXml(items: Quiz15mQuestion[], lastPassageRef: { key: string | null }): string {
  let xml = '';
  for (const item of items) {
    const pTitle = (item.passageTitle || '').trim();
    const pText = (item.passageText || '').trim();
    const pKey = `${pTitle}||${pText}`;

    if ((pTitle || pText) && pKey !== lastPassageRef.key) {
      lastPassageRef.key = pKey;
      if (pTitle) {
        const heading = pTitle.startsWith('Reading (')
          ? pTitle.includes(': Read the short passage')
            ? pTitle
            : `${pTitle}: Read the short passage and choose A, B, or C.`
          : `Reading (${pTitle}): Read the short passage and choose A, B, or C.`;
        xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="0" w:line="210" w:lineRule="exact"/></w:pPr>${runXml(heading, {
          bold: true,
          italic: true,
          sizePt: 9.5,
          colorHex: '1E3A8A',
        })}</w:p>`;
      }
      if (pText) {
        xml += `<w:p><w:pPr><w:spacing w:before="10" w:after="20" w:line="210" w:lineRule="exact"/></w:pPr>${runXml(pText, {
          italic: true,
          sizePt: 9.5,
          colorHex: '0F172A',
        })}</w:p>`;
      }
    }

    // Câu hỏi
    xml += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="230" w:lineRule="exact"/></w:pPr>${runXml(`${item.num}. ${item.question}`, {
      bold: false,
      italic: false,
      sizePt: 10.5,
    })}</w:p>`;

    // Phương án A, B, C với tab stops chuẩn quiz_15m_builder.py
    const formattedOpts = item.options.map((opt, idx) => `${['A', 'B', 'C'][idx]}. ${opt}`);
    const maxOptLen = Math.max(...formattedOpts.map((o) => o.length));
    const totalOptLen = formattedOpts.reduce((acc, o) => acc + o.length, 0);

    const rPr10 = `<w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b w:val="0"/><w:i w:val="0"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>`;
    if (maxOptLen > 34 || totalOptLen > 92) {
      xml += `<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="5256"/></w:tabs><w:spacing w:before="0" w:after="10" w:line="220" w:lineRule="exact"/></w:pPr><w:r>${rPr10}<w:t>${escapeXml(formattedOpts[0])}</w:t><w:tab/><w:t>${escapeXml(formattedOpts[1])}</w:t><w:br/><w:t>${escapeXml(formattedOpts[2])}</w:t></w:r></w:p>`;
    } else {
      xml += `<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="3485"/><w:tab w:val="left" w:pos="6998"/></w:tabs><w:spacing w:before="0" w:after="10" w:line="220" w:lineRule="exact"/></w:pPr><w:r>${rPr10}<w:t>${escapeXml(formattedOpts[0])}</w:t><w:tab/><w:t>${escapeXml(formattedOpts[1])}</w:t><w:tab/><w:t>${escapeXml(formattedOpts[2])}</w:t></w:r></w:p>`;
    }
  }
  return xml;
}

function render20QuestionsPageXml(
  exam: Quiz15mExamModel,
  schoolName: string,
  schoolYear: string
): string {
  const school = (schoolName || '').trim() || 'TRƯỜNG THCS ........';
  const year = (schoolYear || '').trim() || exam.year || '2026 - 2027';
  const unitFontPt = exam.unitTitle.length > 55 ? 10.5 : 11.0;

  const [p1Bold, p1Desc] = splitPartHeader(
    exam.part1Header,
    'Part I: Vocabulary & Communication. ',
    'Choose the best answer A, B, or C to complete the sentences.'
  );
  const [p2Bold, p2Desc] = splitPartHeader(
    exam.part2Header,
    'Part II: Grammar & Reading. ',
    'Choose the best answer A, B, or C to complete the sentences or questions.'
  );

  const headerTableXml = `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="0" w:type="auto"/>
      <w:jc w:val="center"/>
      <w:tblLayout w:type="fixed"/>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="5270"/><w:gridCol w:w="5270"/></w:tblGrid>
    <w:tr>
      <w:tc><w:tcPr><w:tcW w:w="5270" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="230" w:lineRule="exact"/></w:pPr>${runXml(school.toUpperCase(), { bold: true, italic: false, sizePt: 10.5 })}</w:p></w:tc>
      <w:tc><w:tcPr><w:tcW w:w="5270" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="230" w:lineRule="exact"/><w:jc w:val="right"/></w:pPr>${runXml(`BÀI KIỂM TRA 15 PHÚT • NĂM HỌC ${year}`, { bold: true, italic: false, sizePt: 10.5 })}</w:p></w:tc>
    </w:tr>
    <w:tr>
      <w:tc><w:tcPr><w:tcW w:w="5270" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="230" w:lineRule="exact"/></w:pPr>${runXml(`Họ và tên: ......................................... Lớp: ${exam.grade}.....`, { bold: false, italic: false, sizePt: 10 })}</w:p></w:tc>
      <w:tc><w:tcPr><w:tcW w:w="5270" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="230" w:lineRule="exact"/><w:jc w:val="right"/></w:pPr>${runXml(`MÔN: TIẾNG ANH ${exam.grade} • MÃ ĐỀ: ${exam.code}`, { bold: true, italic: false, sizePt: 10.5, colorHex: '1D4ED8' })}</w:p></w:tc>
    </w:tr>
  </w:tbl>`;

  const unitTitleXml = `<w:p><w:pPr><w:spacing w:before="10" w:after="20" w:line="230" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr>${runXml(exam.unitTitle.toUpperCase(), {
    bold: true,
    italic: false,
    sizePt: unitFontPt,
    colorHex: '0F172A',
  })}</w:p>`;

  const p1HeaderXml = `<w:p><w:pPr><w:spacing w:before="10" w:after="10" w:line="230" w:lineRule="exact"/></w:pPr>${runXml(p1Bold, { bold: true, italic: false, sizePt: 10.5, preserveSpace: true })}${runXml(p1Desc, { bold: false, italic: true, sizePt: 10 })}</w:p>`;
  const p2HeaderXml = `<w:p><w:pPr><w:spacing w:before="20" w:after="10" w:line="230" w:lineRule="exact"/></w:pPr>${runXml(p2Bold, { bold: true, italic: false, sizePt: 10.5, preserveSpace: true })}${runXml(p2Desc, { bold: false, italic: true, sizePt: 10 })}</w:p>`;

  const lastPassageRef = { key: null as string | null };
  const part1Items = exam.questions.slice(0, 10);
  const part2Items = exam.questions.slice(10, 20);

  const endXml = `<w:p><w:pPr><w:spacing w:before="20" w:after="0" w:line="210" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr>${runXml('--- HẾT ---', {
    bold: true,
    italic: true,
    sizePt: 9.5,
    colorHex: '64748B',
  })}</w:p>`;

  return (
    headerTableXml +
    unitTitleXml +
    p1HeaderXml +
    renderQuestionBlockXml(part1Items, lastPassageRef) +
    p2HeaderXml +
    renderQuestionBlockXml(part2Items, lastPassageRef) +
    endXml
  );
}

function renderAnswerSheetPageXml(): string {
  return (
    compactPageBreakXml() +
    `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><wp:extent cx="6080760" cy="8597866"/><wp:docPr id="1" name="Picture 1"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="phieu_trac_nghiem_20_cau.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId9"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="6080760" cy="8597866"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
  );
}

const TABLE_BORDERS_XML = `<w:tblBorders>
  <w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/>
  <w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/>
  <w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/>
  <w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/>
  <w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/>
  <w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>
</w:tblBorders>`;

function renderSingleAnswerKeyPageXml(exam: Quiz15mExamModel, schoolYear: string): string {
  const year = (schoolYear || '').trim() || exam.year || '2026 - 2027';
  const ans = exam.questions.map((q) => q.correctLetter);

  const titleXml = `<w:p><w:pPr><w:spacing w:before="80" w:after="40"/><w:jc w:val="center"/></w:pPr>${runXml('BẢNG ĐÁP ÁN ĐỀ KIỂM TRA 15 PHÚT (RÚT GỌN)', {
    bold: true,
    italic: false,
    sizePt: 13,
    colorHex: 'B91C1C',
  })}</w:p>`;

  const subXml = `<w:p><w:pPr><w:spacing w:before="0" w:after="120"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b w:val="0"/><w:i/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr><w:t>${escapeXml(`Môn: Tiếng Anh ${exam.grade} • ${exam.unitTitle} • Năm học ${year}`)}</w:t><w:br/><w:t>(Mỗi câu đúng 0.5 điểm • Thang điểm 10.0 • Dành cho Giáo viên chấm điểm)</w:t></w:r></w:p>`;

  const colW = 2100;
  const headers = ['Câu', `Mã ${exam.code}`, 'Câu', `Mã ${exam.code}`];
  const hdrRow = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${headers
    .map(
      (h) =>
        `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/><w:jc w:val="center"/></w:pPr>${runXml(h, {
          bold: true,
          italic: false,
          sizePt: 10.5,
        })}</w:p></w:tc>`
    )
    .join('')}</w:tr>`;

  let rowsXml = '';
  for (let r = 1; r <= 10; r++) {
    const shade = r % 2 === 0 ? `<w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>` : '';
    const a1 = ans[r - 1] || '';
    const a2 = ans[r + 9] || '';
    rowsXml += `<w:tr><w:trPr><w:cantSplit/></w:trPr>
      <w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(String(r), { bold: true, italic: false, sizePt: 10.5 })}</w:p></w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(a1, { bold: true, italic: false, sizePt: 10.5, colorHex: 'DC2626' })}</w:p></w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(String(r + 10), { bold: true, italic: false, sizePt: 10.5 })}</w:p></w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(a2, { bold: true, italic: false, sizePt: 10.5, colorHex: 'DC2626' })}</w:p></w:tc>
    </w:tr>`;
  }

  const tblXml = `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="0" w:type="auto"/>
      <w:jc w:val="center"/>
      <w:tblLayout w:type="fixed"/>
      ${TABLE_BORDERS_XML}
    </w:tblPr>
    <w:tblGrid>${[0, 1, 2, 3].map(() => `<w:gridCol w:w="${colW}"/>`).join('')}</w:tblGrid>
    ${hdrRow}${rowsXml}
  </w:tbl>`;

  return compactPageBreakXml() + titleXml + subXml + tblXml;
}

function renderMultiAnswerKeyPagesXml(exams: Quiz15mExamModel[], schoolYear: string): string {
  if (exams.length === 0) return '';
  if (exams.length === 1) return renderSingleAnswerKeyPageXml(exams[0], schoolYear);

  const first = exams[0];
  const last = exams[exams.length - 1];
  const year = (schoolYear || '').trim() || first.year || '2026 - 2027';

  let xml = compactPageBreakXml();
  xml += `<w:p><w:pPr><w:spacing w:before="40" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(
    `BẢNG ĐÁP ÁN TỔNG HỢP (${exams.length} MÃ ĐỀ: ${first.code} - ${last.code})`,
    { bold: true, italic: false, sizePt: 12.5, colorHex: 'B91C1C' }
  )}</w:p>`;
  xml += `<w:p><w:pPr><w:spacing w:before="0" w:after="80"/><w:jc w:val="center"/></w:pPr>${runXml(
    `Môn: Tiếng Anh ${first.grade} • ${first.unitTitle} • Năm học ${year} (0.5đ/câu)`,
    { bold: false, italic: true, sizePt: 10 }
  )}</w:p>`;

  const chunkSize = 10;
  for (let start = 0; start < exams.length; start += chunkSize) {
    const chunk = exams.slice(start, start + chunkSize);
    xml += `<w:p><w:pPr><w:keepNext/><w:spacing w:before="60" w:after="20"/></w:pPr>${runXml(
      `Cụm mã đề ${chunk[0].code} – ${chunk[chunk.length - 1].code}:`,
      { bold: true, italic: false, sizePt: 9.5, colorHex: '1E3A8A' }
    )}</w:p>`;

    const qColW = 792;
    const codeColW = Math.round(Math.min(0.85, 6.75 / Math.max(1, chunk.length)) * 1440);
    const gridCols = `<w:gridCol w:w="${qColW}"/>` + chunk.map(() => `<w:gridCol w:w="${codeColW}"/>`).join('');

    const hdrRow =
      `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>` +
      `<w:tc><w:tcPr><w:tcW w:w="${qColW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/></w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml('Câu', { bold: true, italic: false, sizePt: 9 })}</w:p></w:tc>` +
      chunk
        .map(
          (m) =>
            `<w:tc><w:tcPr><w:tcW w:w="${codeColW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/></w:pPr>${runXml(m.code, { bold: true, italic: false, sizePt: 9, colorHex: '1E3A8A' })}</w:p></w:tc>`
        )
        .join('') +
      `</w:tr>`;

    let rowsXml = '';
    for (let r = 1; r <= 20; r++) {
      const shade = r % 2 === 0 ? `<w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>` : '';
      rowsXml +=
        `<w:tr><w:trPr><w:cantSplit/></w:trPr>` +
        `<w:tc><w:tcPr><w:tcW w:w="${qColW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="10" w:after="10" w:line="200" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr>${runXml(String(r), { bold: true, italic: false, sizePt: 9 })}</w:p></w:tc>` +
        chunk
          .map((m, idx) => {
            const ch = m.questions[r - 1]?.correctLetter || '';
            const color = idx % 2 === 0 ? 'B91C1C' : '1D4ED8';
            return `<w:tc><w:tcPr><w:tcW w:w="${codeColW}" w:type="dxa"/>${shade}</w:tcPr><w:p><w:pPr><w:spacing w:before="10" w:after="10" w:line="200" w:lineRule="exact"/><w:jc w:val="center"/></w:pPr>${runXml(ch, { bold: true, italic: false, sizePt: 9, colorHex: color })}</w:p></w:tc>`;
          })
          .join('') +
        `</w:tr>`;
    }

    xml += `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/>${TABLE_BORDERS_XML}</w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${hdrRow}${rowsXml}</w:tbl>`;
  }

  return xml;
}

function wrapDocumentXml(bodyContentXml: string): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    ${bodyContentXml}
    <w:sectPr>
      <w:pgSz w:w="11909" w:h="16834"/>
      <w:pgMar w:top="320" w:right="680" w:bottom="320" w:left="680" w:header="720" w:footer="720" w:gutter="0"/>
      <w:cols w:space="720"/>
      <w:docGrid w:linePitch="360"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

async function packageDocxBlob(documentXml: string, includeImage: boolean): Promise<Blob> {
  const enc = new TextEncoder();
  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: enc.encode(CONTENT_TYPES_XML) },
    { name: '_rels/.rels', data: enc.encode(ROOT_RELS_XML) },
    { name: 'docProps/core.xml', data: enc.encode(CORE_XML) },
    { name: 'docProps/app.xml', data: enc.encode(APP_XML) },
    { name: 'word/document.xml', data: enc.encode(documentXml) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(buildDocumentRelsXml(includeImage)) },
    { name: 'word/styles.xml', data: enc.encode(STYLES_XML) },
    { name: 'word/settings.xml', data: enc.encode(SETTINGS_XML) },
    { name: 'word/webSettings.xml', data: enc.encode(WEB_SETTINGS_XML) },
    { name: 'word/fontTable.xml', data: enc.encode(FONT_TABLE_XML) },
  ];

  if (includeImage) {
    const pngBytes = await fetchAnswerSheetPng();
    entries.push({ name: 'word/media/image1.png', data: pngBytes });
  }

  return buildZipStoreBlob(
    entries,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
}

export interface Export15mDocxOptions {
  schoolName?: string;
  schoolYear?: string;
  includeAnswerSheet?: boolean;
  includeAnswerKey?: boolean;
}

export async function generateSingle15mExamDocxBlob(
  exam: Quiz15mExamModel,
  options: Export15mDocxOptions = {}
): Promise<Blob> {
  const schoolName = options.schoolName || 'TRƯỜNG THCS ........';
  const schoolYear = options.schoolYear || exam.year || '2026 - 2027';
  const includeSheet = options.includeAnswerSheet !== false;
  const includeKey = options.includeAnswerKey !== false;

  let bodyXml = render20QuestionsPageXml(exam, schoolName, schoolYear);
  if (includeSheet) {
    bodyXml += renderAnswerSheetPageXml();
  }
  if (includeKey) {
    bodyXml += renderSingleAnswerKeyPageXml(exam, schoolYear);
  }

  return packageDocxBlob(wrapDocumentXml(bodyXml), includeSheet);
}

export async function generateMulti15mUnitDocxBlob(
  exams: Quiz15mExamModel[],
  options: Export15mDocxOptions = {}
): Promise<Blob> {
  if (exams.length === 0) {
    throw new Error('Danh sách mã đề trống.');
  }
  const schoolName = options.schoolName || 'TRƯỜNG THCS ........';
  const schoolYear = options.schoolYear || exams[0].year || '2026 - 2027';
  const includeSheet = options.includeAnswerSheet !== false;
  const includeKey = options.includeAnswerKey !== false;

  const chunks: string[] = [];
  for (let i = 0; i < exams.length; i++) {
    if (i > 0) chunks.push(compactPageBreakXml());
    chunks.push(render20QuestionsPageXml(exams[i], schoolName, schoolYear));
    if (includeSheet) {
      chunks.push(renderAnswerSheetPageXml());
    }
  }
  if (includeKey) {
    chunks.push(renderMultiAnswerKeyPagesXml(exams, schoolYear));
  }

  return packageDocxBlob(wrapDocumentXml(chunks.join('')), includeSheet);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function buildSingleExamFilename(exam: Quiz15mExamModel, includeKey: boolean): string {
  const cleanUnit = exam.unitTitle
    .replace(/^Unit\s*\d+:\s*/i, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const suffix = includeKey ? 'Chuan_3Trang' : 'De_Va_Phieu';
  return `De_15P_Anh_${exam.grade}_Unit_${exam.unitNumber}_${cleanUnit}_Ma_${exam.code}_${suffix}.docx`;
}

export function buildMultiUnitFilename(grade: number, unitNumber: number, unitTitle: string, count: number): string {
  const cleanUnit = unitTitle
    .replace(/^Unit\s*\d+:\s*/i, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const startCode = `${grade}01`;
  const endCode = `${grade}${String(count).padStart(2, '0')}`;
  return `De_15P_Anh_${grade}_Unit_${unitNumber}_${cleanUnit}_${count}Ma_${startCode}-${endCode}.docx`;
}
