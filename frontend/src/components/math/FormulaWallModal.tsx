import { X } from "lucide-react";
import { playSpeech } from "../../utils/audio";

interface Props {
  onClose: () => void;
}

export function FormulaWallModal({ onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-6 max-w-4xl w-full max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-extrabold text-slate-800">九九乘法口诀墙（点一点听读）</h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-slate-100 text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 9 }).map((_, rowIdx) => {
            const b = rowIdx + 1;
            return (
              <div key={b} className="flex flex-wrap gap-1.5">
                {Array.from({ length: b }).map((__, colIdx) => {
                  const a = colIdx + 1;
                  return (
                    <button
                      key={a}
                      onClick={() => void playSpeech(`${a}乘${b}等于${a * b}`, "zh")}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-200 border border-amber-200 text-xs sm:text-sm font-bold text-slate-800 active:scale-95"
                    >
                      {a} × {b} = {a * b}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
