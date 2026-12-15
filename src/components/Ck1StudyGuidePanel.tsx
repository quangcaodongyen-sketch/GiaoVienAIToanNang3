import React, { useEffect, useState } from 'react';
import { BookOpen, Download, FileText, ChevronDown, ChevronUp, Sparkles, Award, Image as ImageIcon } from 'lucide-react';

interface StudyGuideSection {
  heading: string;
  items: string[];
}

interface BuiltinGuide {
  id: string;
  grade: string;
  title: string;
  units: string;
  sections: StudyGuideSection[];
}

interface UploadedGuideFile {
  name: string;
  url: string;
  sizeText?: string;
}

interface StudyGuidesJson {
  uploadedFiles?: UploadedGuideFile[];
  builtinGuides?: BuiltinGuide[];
}

export interface Ck1ResourceItem {
  id: string;
  grade: number;
  setNumber: number;
  category: 'bundle' | 'speaking' | 'speaking_image' | 'exam';
  examCode?: string;
  title: string;
  description: string;
  fileType: string;
  sizeBytes: number;
  url: string;
}

interface Ck1StudyGuidePanelProps {
  grade: number;
  onGoToExam?: () => void;
  compact?: boolean;
}

export const Ck1StudyGuidePanel: React.FC<Ck1StudyGuidePanelProps> = ({
  grade,
  onGoToExam,
  compact = false,
}) => {
  const [guide, setGuide] = useState<BuiltinGuide | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedGuideFile[]>([]);
  const [resources, setResources] = useState<Ck1ResourceItem[]>([]);
  const [openSectionIdx, setOpenSectionIdx] = useState<number>(0);
  const [showAllCodes, setShowAllCodes] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    fetch('/data/ck1StudyGuides.json')
      .then(r => (r.ok ? r.json() : null))
      .then((data: StudyGuidesJson | null) => {
        if (!alive || !data) return;
        const found = (data.builtinGuides || []).find(g => String(g.grade) === String(grade)) || null;
        setGuide(found);
        setUploadedFiles(data.uploadedFiles || []);
      })
      .catch(() => {});

    fetch('/data/ck1Resources.json')
      .then(r => (r.ok ? r.json() : null))
      .then((data: Record<string, Ck1ResourceItem[]> | null) => {
        if (!alive || !data) return;
        setResources(data[String(grade)] || []);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [grade]);

  if (!guide && resources.length === 0) return null;

  const bundleAndSpeaking = resources.filter(r => r.category === 'bundle' || r.category === 'speaking');
  const speakingImages = resources.filter(r => r.category === 'speaking_image');
  const examDocs = resources.filter(r => r.category === 'exam');

  const formatSize = (bytes: number) => {
    if (!bytes) return '';
    return bytes > 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#FBFDF9] via-white to-[#F2F8F4] border-2 border-emerald-300 shadow-md p-4 sm:p-6 text-slate-900 space-y-4">
      {/* Header nổi bật trọng tâm CK1 dịu mắt */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-200/80">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black uppercase tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>🎯 Trọng Tâm Ôn Tập Cuối Kì I (CK1) • Tiếng Anh {grade}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-emerald-950">
            {guide?.title || `Đề Cương & Bộ Đề Cuối Kì I Tiếng Anh ${grade}`}
          </h3>
          {guide?.units && (
            <p className="text-xs sm:text-sm text-slate-600 font-semibold">{guide.units}</p>
          )}
        </div>

        {onGoToExam && (
          <button
            type="button"
            onClick={onGoToExam}
            className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs sm:text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2 shrink-0"
          >
            <Award className="w-4 h-4 text-amber-300" />
            <span>Làm Đề Thi Thử CK1 ({examDocs.length || 12} mã đề)</span>
          </button>
        )}
      </div>

      {/* Các mục Đề cương chuẩn hóa (Units 1-6) */}
      {guide && !compact && (
        <div className="space-y-2.5">
          {guide.sections.map((sec, idx) => {
            const isOpen = openSectionIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-emerald-200/90 shadow-2xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenSectionIdx(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 bg-emerald-50/70 hover:bg-emerald-100/70 transition cursor-pointer"
                >
                  <span className="font-black text-sm sm:text-base text-emerald-950 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{sec.heading}</span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <ul className="p-4 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed bg-white">
                    {sec.items.map((htmlLine, lIdx) => (
                      <li
                        key={lIdx}
                        className="pl-3 border-l-2 border-emerald-400"
                        dangerouslySetInnerHTML={{ __html: htmlLine }}
                      />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tệp đề cương giáo viên tải lên thêm */}
      {uploadedFiles.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
          <div className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-amber-700" />
            <span>Tài liệu Đề cương giáo viên bổ sung thêm:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {uploadedFiles.map((f, i) => (
              <a
                key={i}
                href={f.url}
                download
                className="px-3 py-2 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-xs font-bold text-slate-800 flex items-center gap-1.5 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-amber-700" />
                <span>{f.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Khu vực tải Word (.docx) & Tranh Speaking CK1 */}
      {resources.length > 0 && (
        <div className="pt-2 border-t border-emerald-200/80 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs sm:text-sm font-black text-slate-800">
              📥 Tải Đề Kiểm Tra CK1 (.docx) &amp; Tranh Speaking Lớp {grade} về máy:
            </span>
            {examDocs.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllCodes(v => !v)}
                className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
              >
                {showAllCodes ? 'Thu gọn 12 mã đề lẻ ▲' : `Xem & tải từng mã đề lẻ (${examDocs.length} file) ▼`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {bundleAndSpeaking.map(item => (
              <a
                key={item.id}
                href={item.url}
                download
                className="p-3 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs transition shadow-2xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{item.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {item.fileType} • {formatSize(item.sizeBytes)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold shrink-0 flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải</span>
                </span>
              </a>
            ))}
            {speakingImages.map(img => (
              <a
                key={img.id}
                href={img.url}
                download
                className="p-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs transition shadow-2xs"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{img.title}</div>
                    <div className="text-[11px] text-slate-500">Ảnh Tranh Nói • {formatSize(img.sizeBytes)}</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold shrink-0 flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải</span>
                </span>
              </a>
            ))}
          </div>

          {showAllCodes && examDocs.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1">
              {examDocs.map(doc => (
                <a
                  key={doc.id}
                  href={doc.url}
                  download
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 flex items-center justify-between gap-1.5"
                >
                  <span className="truncate">Mã {doc.examCode}</span>
                  <Download className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
