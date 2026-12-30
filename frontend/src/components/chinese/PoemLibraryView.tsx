import { useEffect, useState } from "react";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Loader2, Search, SlidersHorizontal, Volume2, X } from "lucide-react";
import { api } from "../../api";
import { useSpeech } from "../../hooks/useSpeech";
import type { PoemItem } from "../../types";
import type { BreadcrumbItem } from "../Breadcrumb";
import { LearningLayout } from "../LearningLayout";

const GRADES = [
  { code: "ALL", label: "全部", sub: "155 首" },
  { code: "K1", label: "K1", sub: "小班启蒙" },
  { code: "K2", label: "K2", sub: "中班启蒙" },
  { code: "K3", label: "K3", sub: "大班衔接" },
  { code: "G1", label: "一年级", sub: "G1" },
  { code: "G2", label: "二年级", sub: "G2" },
  { code: "G3", label: "三年级", sub: "G3" },
  { code: "G4", label: "四年级", sub: "G4" },
  { code: "G5", label: "五年级", sub: "G5" },
  { code: "G6", label: "六年级", sub: "G6" },
];

const SOURCE_FILTERS = [
  { code: "ALL", label: "全部" },
  { code: "课内必背", label: "课内必背" },
  { code: "课外扩展", label: "课外扩展" },
];

const THEME_FILTERS = ["ALL", "四季写景", "山水田园", "思乡送别", "边塞爱国", "咏物哲理", "童趣生活"];

interface Props {
  breadcrumbs: BreadcrumbItem[];
  selectedPoem: PoemItem | null;
  onSelectPoem: (poem: PoemItem | null) => void;
}

export function PoemLibraryView({ breadcrumbs, selectedPoem, onSelectPoem }: Props) {
  const [grade, setGrade] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [themeFilter, setThemeFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [poems, setPoems] = useState<PoemItem[]>([]);
  const [total, setTotal] = useState(155);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [loading, setLoading] = useState(false);
  const { loadingKey, speak } = useSpeech();

  useEffect(() => {
    setLoading(true);
    void api
      .listPoems(grade, query, sourceFilter, themeFilter)
      .then((res) => {
        setPoems(res.poems);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [grade, query, sourceFilter, themeFilter]);

  const readPoem = (poem: PoemItem) => {
    const fullText = `${poem.title}，${poem.dynasty}，${poem.author}。\n${poem.lines.map((l) => l.text).join("\n")}`;
    void speak(`poem-${poem.id}`, fullText, "zh", poem.audio_url);
  };

  if (selectedPoem) {
    const selectedIdx = poems.findIndex((p) => p.id === selectedPoem.id);
    return (
      <LearningLayout breadcrumbs={breadcrumbs} alignBreadcrumbWithContent>
        <div className="min-h-[calc(100vh-160px)] p-4 sm:p-6 bg-gradient-to-b from-rose-50/60 to-amber-50/40 flex flex-col items-center">
          <div className="w-full max-w-3xl bg-white rounded-3xl border-4 border-rose-100 shadow-lg p-6 sm:p-9 flex flex-col justify-between min-h-[480px]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">{selectedPoem.title}</h2>
                    <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-extrabold">
                      {selectedPoem.grade}
                    </span>
                    {selectedPoem.source_tag && (
                      <span
                        className={`px-2.5 py-0.5 rounded-xl text-xs font-extrabold ${
                          selectedPoem.source_tag === "课内必背"
                            ? "bg-sky-100 text-sky-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {selectedPoem.source_tag}
                      </span>
                    )}
                    {selectedPoem.theme_tag && (
                      <span className="px-2.5 py-0.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                        {selectedPoem.theme_tag}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 mt-1">
                    〔{selectedPoem.dynasty}〕{selectedPoem.author}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPinyin((v) => !v)}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border transition-all ${
                      showPinyin
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    }`}
                  >
                    {showPinyin ? "拼音：开" : "拼音：关"}
                  </button>
                  <button
                    disabled={loadingKey === `poem-${selectedPoem.id}`}
                    onClick={() => readPoem(selectedPoem)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-rose-500 hover:bg-rose-600 disabled:opacity-70 text-white font-bold text-sm shadow active:scale-95"
                  >
                    {loadingKey === `poem-${selectedPoem.id}` ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    {loadingKey === `poem-${selectedPoem.id}` ? "加载语音..." : "整首朗读"}
                  </button>
                </div>
              </div>

              <div className="space-y-4 py-2">
                {selectedPoem.lines.map((ln, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={loadingKey === `line-${idx}`}
                    onClick={() => void speak(`line-${idx}`, ln.text, "zh")}
                    className={`w-full text-center hover:bg-amber-50/70 rounded-2xl py-2 px-3 transition-all flex flex-wrap justify-center gap-x-1.5 gap-y-2 ${
                      loadingKey === `line-${idx}` ? "bg-amber-50 opacity-80" : ""
                    }`}
                    title="点击朗读这一句"
                  >
                    {ln.chars.map((ch, ci) => (
                      <span key={ci} className="inline-flex flex-col items-center min-w-[24px]">
                        {showPinyin && (
                          <span className="text-[11px] font-bold text-rose-500 h-4 leading-4">
                            {ln.pinyin[ci] || ""}
                          </span>
                        )}
                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-800 leading-tight">{ch}</span>
                      </span>
                    ))}
                  </button>
                ))}
              </div>

              {selectedPoem.meaning && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900 leading-relaxed">
                  <div className="font-extrabold flex items-center gap-1.5 mb-1">
                    <BookOpen className="w-4 h-4" /> 白话诗意
                  </div>
                  {selectedPoem.meaning}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-5 mt-5 border-t border-slate-100">
              <button
                type="button"
                disabled={selectedIdx <= 0}
                onClick={() => selectedIdx > 0 && onSelectPoem(poems[selectedIdx - 1])}
                className="flex items-center gap-1 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
                上一首
              </button>
              <span className="text-xs font-bold text-slate-400">
                {selectedIdx >= 0 ? `${selectedIdx + 1} / ${poems.length}` : ""}
              </span>
              <button
                type="button"
                disabled={selectedIdx < 0 || selectedIdx >= poems.length - 1}
                onClick={() => selectedIdx < poems.length - 1 && onSelectPoem(poems[selectedIdx + 1])}
                className="flex items-center gap-1 px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs sm:text-sm disabled:opacity-40 active:scale-95"
              >
                下一首
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </LearningLayout>
    );
  }

  const gradeSidebar = (
    <aside className="learning-menu learning-menu--compact bg-white border-slate-200/80">
      {GRADES.map((g) => (
        <button
          key={g.code}
          onClick={() => setGrade(g.code)}
          className={`learning-menu-item flex items-center justify-between gap-2 transition-all ${
            grade === g.code ? "bg-rose-500 text-white shadow-md" : "text-slate-700 hover:bg-rose-50"
          }`}
        >
          <span className="font-extrabold text-sm">{g.label}</span>
          <span className={`text-[10px] ${grade === g.code ? "text-rose-100" : "text-slate-400"}`}>{g.sub}</span>
        </button>
      ))}
    </aside>
  );

  const activeFilterSummary = [
    sourceFilter !== "ALL" ? sourceFilter : "",
    themeFilter !== "ALL" ? themeFilter : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <LearningLayout sidebar={gradeSidebar} mobileSplitSidebar breadcrumbs={breadcrumbs}>
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3 py-1.5 flex-1 min-w-[160px] shadow-xs focus-within:border-rose-300">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`搜索诗名、作者或诗句（${total} 首）`}
                className="w-full text-xs sm:text-sm outline-none bg-transparent"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="清空搜索"
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className={`inline-flex items-center rounded-2xl border overflow-hidden shrink-0 transition-all ${
                showFilterPanel || activeFilterSummary
                  ? "bg-rose-50 border-rose-300 text-rose-700"
                  : "bg-white border-slate-200 text-slate-600"
              }`}
            >
              <button
                type="button"
                onClick={() => setShowFilterPanel((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold hover:bg-black/5 transition-colors active:scale-95"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[120px] truncate">{activeFilterSummary || "筛选"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${showFilterPanel ? "rotate-180" : ""}`}
                />
              </button>

              {activeFilterSummary && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("ALL");
                    setThemeFilter("ALL");
                  }}
                  aria-label="重置筛选"
                  title="重置筛选"
                  className="px-2 py-1.5 border-l border-rose-200 text-rose-500 hover:text-rose-700 hover:bg-rose-100/70 transition-colors active:scale-95"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="text-xs font-bold text-slate-400 shrink-0 ml-auto">
              {poems.length} 首
            </span>
          </div>

          {showFilterPanel && (
            <div className="bg-white rounded-2xl border border-rose-100 shadow-sm p-3 space-y-2.5">
              <div className="text-[11px] font-extrabold text-slate-400">来源</div>
              <div className="flex flex-wrap gap-1.5">
                {SOURCE_FILTERS.map((sf) => (
                  <button
                    key={sf.code}
                    type="button"
                    onClick={() => setSourceFilter(sf.code)}
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all ${
                      sourceFilter === sf.code
                        ? "bg-sky-500 text-white shadow-xs"
                        : "bg-slate-50 text-slate-600 hover:bg-sky-50"
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-extrabold text-slate-400 pt-0.5">题材</div>
              <div className="flex flex-wrap gap-1.5">
                {THEME_FILTERS.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setThemeFilter(tf)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                      themeFilter === tf
                        ? "bg-emerald-500 text-white shadow-xs"
                        : "bg-slate-50 text-slate-600 hover:bg-emerald-50"
                    }`}
                  >
                    {tf === "ALL" ? "全部题材" : tf}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400">正在加载诗词库...</div>
        ) : poems.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400">没有找到匹配的古诗</div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3.5">
            {poems.map((p) => (
              <button
                key={p.id}
                onClick={() => onSelectPoem(p)}
                className="bg-white rounded-2xl p-4 shadow-xs hover:shadow-md border-2 border-rose-100 hover:border-rose-300 transition-all active:scale-95 text-left flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-800 text-base truncate">
                      {p.id}. {p.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      〔{p.dynasty}〕{p.author}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-extrabold shrink-0">
                    {p.grade}
                  </span>
                </div>
                {(p.source_tag || p.theme_tag) && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {p.source_tag && (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                          p.source_tag === "课内必背"
                            ? "bg-sky-50 text-sky-700"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        {p.source_tag}
                      </span>
                    )}
                    {p.theme_tag && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        {p.theme_tag}
                      </span>
                    )}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </LearningLayout>
  );
}
