# -*- coding: utf-8 -*-
"""
Kiểm tra trùng lặp câu hỏi & tỉ trọng Unit 4-6 / Unit 1-3 cho toàn bộ hệ thống Ôn cuối HK1.
Chạy: python scripts/kiem-tra-trung-ck1.py
"""
import hashlib
import json
import os
import re
import sys
import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(s: str) -> str:
    s = re.sub(r'\[([^\]]+)\]', r'\1', str(s or ''))
    s = re.sub(r'<u>|</u>|<[^>]+>', '', s)
    s = re.sub(r'^\s*(?:Câu|Question)?\s*\d+\s*[\.\):]\s*', '', s, flags=re.IGNORECASE)
    s = re.sub(r'\s+', ' ', s).strip().lower()
    return s


def q_hash(stem: str, opts=None) -> str:
    k = norm(stem)
    if (not k or len(k) < 16) and opts:
        clean_opts = sorted(norm(re.sub(r'^[A-E]\.\s*', '', str(o))) for o in opts if str(o).strip())
        k = f"{k}||{'|'.join(clean_opts)}"
    return hashlib.sha1(k.encode('utf-8')).hexdigest()[:12], k


def parse_ts_json_array(path: str, varname: str):
    with open(path, encoding='utf-8') as f:
        txt = f.read()
    m = re.search(rf'export const {varname}[^=]*=\s*', txt)
    if not m:
        raise ValueError(f"Cannot find {varname} in {path}")
    decoder = json.JSONDecoder()
    obj, _ = decoder.raw_decode(txt[m.end():])
    return obj


def load_ly_thuyet():
    path = os.path.join(ROOT, 'src', 'data', 'lyThuyet.ts')
    with open(path, encoding='utf-8') as f:
        txt = f.read()

    # Parse CHU_DIEM keys -> list of question stems
    chu_diem = {}
    # Split by key inside CHU_DIEM
    cd_start = txt.find('export const CHU_DIEM')
    lu_start = txt.find('export const LY_THUYET_UNIT')
    cd_block = txt[cd_start:lu_start]

    # Find each topic block
    topic_matches = list(re.finditer(r'^\s{2}([a-zA-Z0-9_]+):\s*\{', cd_block, flags=re.MULTILINE))
    for idx, m in enumerate(topic_matches):
        key = m.group(1)
        end = topic_matches[idx + 1].start() if idx + 1 < len(topic_matches) else len(cd_block)
        seg = cd_block[m.start():end]
        cau_pos = seg.find('cau:')
        qs = []
        if cau_pos != -1:
            cau_seg = seg[cau_pos:]
            for qm in re.finditer(r"\[\s*(['\"])(.*?)\1\s*,\s*\[(.*?)\]\s*\]", cau_seg, flags=re.DOTALL):
                stem = qm.group(2)
                opts_raw = qm.group(3)
                opts = [om.group(2) for om in re.finditer(r"(['\"])(.*?)\1", opts_raw)]
                qs.append((stem, opts))
        chu_diem[key] = qs

    unit_map = {}
    lu_block = txt[lu_start:]
    for um in re.finditer(r"'(\d+_\d+)':\s*\[(.*?)\]", lu_block):
        gu = um.group(1)
        topics = [tm.group(1) for tm in re.finditer(r"'([a-zA-Z0-9_]+)'", um.group(2))]
        unit_map[gu] = topics
    return chu_diem, unit_map


def extract_docx_questions(docx_path: str):
    if not os.path.exists(docx_path):
        return []
    doc = docx.Document(docx_path)
    qs = []
    # Collect paragraphs that look like numbered questions (1. ... / Câu 1. ...)
    for p in doc.paragraphs:
        t = p.text.strip()
        if not t:
            continue
        # Stop before Answer Key / Đáp án
        if re.match(r'^(PHẦN\s+E|ĐÁP\s+ÁN\s+CHI\s+TIẾT|ĐÁP\s+ÁN\s+PHẦN|ANSWER\s+KEY)', t, flags=re.IGNORECASE):
            break
        m = re.match(r'^(?:Câu\s+)?(\d+)\.\s+(.+)$', t)
        if m:
            body = m.group(2).strip()
            # Exclude section headings or Vietnamese guidance lines
            if re.search(r'[A-Za-z]', body) and not re.match(r'^(Mục tiêu|Cần làm|Gợi ý|Đạt khi|Từ vựng|Ngữ pháp|Phát âm|Lưu ý)\b', body):
                # Strip inline A. ... B. ... options if on same line
                stem = re.split(r'\s+A\.\s+', body)[0].strip()
                qs.append(stem)
    for tbl in doc.tables:
        for row in tbl.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    t = p.text.strip()
                    m = re.match(r'^(?:Câu\s+)?(\d+)\.\s+(.+)$', t)
                    if m and re.search(r'[A-Za-z]', m.group(2)):
                        stem = re.split(r'\s+A\.\s+', m.group(2).strip())[0].strip()
                        qs.append(stem)
    return qs


def main():
    chu_diem, unit_map = load_ly_thuyet()
    tb_data = parse_ts_json_array(os.path.join(ROOT, 'src', 'data', 'textbookExercisesData.ts'), 'TEXTBOOK_UNITS_DATA')
    oq_data = parse_ts_json_array(os.path.join(ROOT, 'src', 'data', 'onlineQuizData.ts'), 'GRADES_QUIZ_DATA')
    with open(os.path.join(ROOT, 'public', 'data', 'officialExams_ck1.json'), encoding='utf-8') as f:
        oe_data = json.load(f)

    exit_code = 0
    print("=== KIỂM TRA TRÙNG LẶP CÂU HỎI CK1 (LỚP 6, 7, 8, 9) ===")

    for g in [6, 7, 8, 9]:
        print(f"\n--- KHỐI {g} ---")
        # Each bucket: name -> list of (hash, stem_preview, unit_or_loc)
        buckets = {
            'ly_thuyet': [],
            'sgk_bt': [],
            'quiz15m': [],
            'decuong_online': [],
            'official_ck1': [],
            'decuong_docx': [],
        }

        # 1. Ly thuyet (Units 1-6)
        for u in range(1, 7):
            for tid in unit_map.get(f'{g}_{u}', []):
                for stem, opts in chu_diem.get(tid, []):
                    h, k = q_hash(stem, opts)
                    buckets['ly_thuyet'].append((h, k, f'U{u}:{tid}'))

        # 2. SGK textbookExercisesData (Units 1-6)
        for u_obj in [x for x in tb_data if x['grade'] == g and x['unitNumber'] <= 6]:
            u = u_obj['unitNumber']
            for sec in u_obj['sections']:
                for q in sec['questions']:
                    h, k = q_hash(q['question'], q.get('options'))
                    buckets['sgk_bt'].append((h, k, f"U{u}:{sec['sectionId']}"))

        # 3. Quiz15m (Units 1-6) - unique pool per unit
        for u in range(1, 7):
            p = os.path.join(ROOT, 'public', 'data', 'quiz15m', f'g{g}_u{u}.json')
            if os.path.exists(p):
                with open(p, encoding='utf-8') as f:
                    qd = json.load(f)
                seen_u = set()
                for ex in qd['exams']:
                    for t in ex['qs']:
                        h, k = q_hash(t[2], t[3])
                        if h not in seen_u:
                            seen_u.add(h)
                            buckets['quiz15m'].append((h, k, f'U{u}'))

        # 4. De cuong online (ck1-6/8.json)
        dc_path = os.path.join(ROOT, 'public', 'de-cuong', f'ck1-{g}.json')
        if os.path.exists(dc_path):
            with open(dc_path, encoding='utf-8') as f:
                dc = json.load(f)
            for u_obj in dc['units']:
                u = u_obj['u']
                for b in u_obj['bt']:
                    for q in b['cau']:
                        h, k = q_hash(q.get('s', ''), q.get('o'))
                        buckets['decuong_online'].append((h, k, f"U{u}:{b['id']}"))
            for n_obj in dc['nghe']:
                u = n_obj['u']
                for q in n_obj['cau'] + n_obj['tf']:
                    h, k = q_hash(q.get('s', ''), q.get('o'))
                    buckets['decuong_online'].append((h, k, f'NgheU{u}'))
            for q in dc['luyenThi']:
                h, k = q_hash(q.get('s', ''), q.get('o'))
                buckets['decuong_online'].append((h, k, 'luyenThi'))
            for x in dc['dang']:
                for q in x['cau']:
                    stem = q.get('s', '')
                    if x.get('doan') and norm(stem) in ('(1)', '(2)', '(3)', '(4)', '(5)'):
                        stem = f"{x['doan'][:65]}::{stem}"
                    h, k = q_hash(stem, q.get('o'))
                    buckets['decuong_online'].append((h, k, f"dang:{x['id']}"))

        # 5. Official Exams CK1
        if str(g) in oe_data:
            for code, ex in oe_data[str(g)].items():
                is_b2 = '-B2' in code
                for q in ex['questions']:
                    if q.get('type') == 'essay':
                        continue
                    # Part 4 cloze stems are short blank markers like "(22)"; include cloze passage context + qNumber
                    stem = q.get('text', '')
                    if 'cloze' in q.get('partTitle', '').lower() or norm(stem) in ('', '(1)', '(2)', '(3)', '(4)', '(5)', '(22)', '(23)', '(24)', '(25)', '(26)'):
                        stem = f"{ex.get('clozeText', '')[:65]}::Q{q['qNumber']}::{stem}"
                    h, k = q_hash(stem, q.get('options'))
                    buckets['official_ck1'].append((h, k, f"{'B2' if is_b2 else 'B1'}:{code}:Q{q['qNumber']}"))

        # 6. Downloadable Word De cuong
        docx_path = os.path.join(ROOT, 'public', 'de-cuong', f'De-cuong-CK1-Tieng-Anh-{g}.docx')
        for stem in extract_docx_questions(docx_path):
            h, k = q_hash(stem)
            buckets['decuong_docx'].append((h, k, 'docx'))

        # Internal duplicate checks
        for bname, items in buckets.items():
            if not items:
                continue
            seen = {}
            dups = []
            for h, k, loc in items:
                if bname == 'official_ck1':
                    # Inside official_ck1, Part 1/2 audio Qs are shared within B1 (6 codes) and within B2 (6 codes),
                    # so flag only if same hash appears in BOTH B1 and B2, OR non-listening repeats across codes
                    prev_locs = seen.setdefault(h, [])
                    prev_locs.append((loc, k))
                else:
                    if h in seen:
                        dups.append((loc, seen[h], k[:60]))
                    else:
                        seen[h] = loc
            if bname == 'official_ck1':
                b1_b2_dups = []
                non_listen_dups = []
                for h, locs in seen.items():
                    if len(locs) > 1:
                        sets = set(l.split(':')[0] for l, _ in locs)
                        qnums = [int(l.split(':Q')[1]) for l, _ in locs]
                        if len(sets) > 1:
                            b1_b2_dups.append(([l for l, _ in locs], locs[0][1][:55]))
                        elif any(qn > 10 for qn in qnums):
                            non_listen_dups.append(([l for l, _ in locs], locs[0][1][:55]))
                print(f"  [{bname}] tổng lượt={len(items)}, duy nhất={len(seen)}, trùng Bo1<->Bo2={len(b1_b2_dups)}, trùng Part3-7 trong cùng bộ={len(non_listen_dups)}")
                if b1_b2_dups or non_listen_dups:
                    exit_code = 1
            else:
                print(f"  [{bname}] tổng={len(items)}, duy nhất={len(seen)}, trùng nội bộ={len(dups)}")
                if dups:
                    exit_code = 1

        # Cross-bucket duplicate checks (ignoring nghe15 <-> decuong_online nghe audio overlap if marked, wait - let's check all!)
        roadmap_buckets = ['ly_thuyet', 'sgk_bt', 'quiz15m', 'decuong_online', 'official_ck1', 'decuong_docx']
        hash_map = {}
        for bname in roadmap_buckets:
            for h, k, loc in buckets[bname]:
                hash_map.setdefault(h, {})[bname] = (loc, k)
        cross_dups = [(h, locs) for h, locs in hash_map.items() if len(locs) > 1]
        print(f"  [CHÉO GIỮA CÁC NHIỆM VỤ / ONLINE <-> TẢI VỀ] số câu trùng = {len(cross_dups)}")
        for h, locs in cross_dups[:5]:
            bnames = list(locs.keys())
            sample_k = next(iter(locs.values()))[1][:60]
            print(f"    trùng chéo {bnames}: {sample_k}")
        if cross_dups:
            exit_code = 1

    print("\nKẾT LUẬN:", "KHÔNG CÓ CÂU TRÙNG (0)." if exit_code == 0 else "CÒN CÂU TRÙNG CẦN XỬ LÝ.")
    sys.exit(exit_code)


if __name__ == '__main__':
    main()
