import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { ArrowUp, Bot, MessageCircle, Send, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createUserFeedback } from '../api/client';
import type { AuthUser } from '../api/types';

type Role = 'assistant' | 'user';

type ChatMessage = {
  id: string;
  role: Role;
  text: string;
  refs?: string[];
  feedback?: 'up' | 'down';
};

type RagSnippet = {
  id: string;
  keywords: string[];
  answer: string;
  refs: string[];
};

type FloatingActionsProps = {
  currentUser?: AuthUser | null;
};

const RAG_KB: RagSnippet[] = [
  {
    id: 'vat-threshold',
    keywords: ['500', 'nguong', 'ngưỡng', 'doanh thu', 'ho kinh doanh', 'hộ kinh doanh'],
    answer:
      'Trong ứng dụng, ngưỡng doanh thu năm 500 triệu VND được dùng làm mốc theo dõi rủi ro tuân thủ thuế. Khi tỷ lệ tiền gần ngưỡng, bạn nên ra sổ đối soát dữ liệu trước khi chốt kỳ.',
    refs: ['Quy tắc nội bộ Scaify', 'Màn hình Điểm tuân thủ'],
  },
  {
    id: 'vat-tncn',
    keywords: ['gtgt', 'tncn', 'thuế', 'thue', 'tính thuế', 'tinh thue', 'công thức', 'cong thuc'],
    answer:
      'Luồng backend hiện tính thuế dựa trên doanh thu thuần sau khi trừ phí sàn và hoàn trả, sau đó áp tỷ lệ theo nhóm ngành để ra GTGT/TNCN ước tính.',
    refs: ['API /api/{job_id}/tax', 'Tax calculator service'],
  },
  {
    id: 'ocr-confirm',
    keywords: ['ocr', 'hóa đơn', 'hoa don', 'xác nhận', 'xac nhan', 'cảnh báo', 'canh bao'],
    answer:
      'Nếu hệ thống báo cần xác nhận OCR, bạn nên đối soát tổng tiền, ngày phát hành và mã số thuế tổ chức khấu trừ trước khi xuất báo cáo.',
    refs: ['API /api/{job_id}/extraction', 'Màn hình Tải dữ liệu'],
  },
];

const STARTER: ChatMessage = {
  id: 'starter',
  role: 'assistant',
  text: 'Xin chào! Mình là Kaify Bot, trợ lý đồng hành cùng bạn tại Scaify. Bạn cần mình hỗ trợ điều gì về thuế TMĐT hôm nay?',
  refs: ['Nội bộ Scaify'],
};

function pickRagAnswer(question: string): Omit<ChatMessage, 'id' | 'role'> {
  const q = question.toLowerCase();
  let best: RagSnippet | null = null;
  let bestScore = 0;

  for (const item of RAG_KB) {
    const score = item.keywords.reduce((acc, kw) => (q.includes(kw) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }

  if (!best || bestScore === 0) {
    return {
      text: 'Mình chưa tìm thấy quy tắc phù hợp trong kho dữ liệu hiện tại. Bạn có thể hỏi cụ thể hơn, ví dụ: ngưỡng 500 triệu, GTGT/TNCN, hoặc xác nhận OCR.',
      refs: ['Nội bộ Scaify'],
    };
  }

  return { text: best.answer, refs: best.refs };
}

export default function FloatingActions({ currentUser }: FloatingActionsProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [input, setInput] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackType, setFeedbackType] = useState<'helpful' | 'inaccurate'>('helpful');
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([STARTER]);
  const dragState = useRef({
    offsetX: 0,
    offsetY: 0,
    startX: 0,
    startY: 0,
    moved: false,
  });
  const suppressClick = useRef(false);

  useEffect(() => {
    const toggleVisibility = () => setIsVisible(window.pageYOffset > 240);
    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const canSend = input.trim().length > 0;

  const actionItems = useMemo(
    () => [
      { id: 'agent', label: 'Kaify Bot', icon: Bot, onClick: () => setShowChat(true), always: true },
      {
        id: 'feedback',
        label: 'Góp ý',
        icon: MessageCircle,
        onClick: () => {
          setFeedbackError(null);
          setShowFeedbackModal(true);
        },
        always: true,
      },
      { id: 'top', label: 'Lên đầu', icon: ArrowUp, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }), always: false },
    ],
    []
  );

  const askAgent = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    const question = input.trim();
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: question };
    const ai = pickRagAnswer(question);
    const aiMsg: ChatMessage = { id: `a-${Date.now()}`, role: 'assistant', text: ai.text, refs: ai.refs };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
  };

  const setMessageFeedback = (id: string, value: 'up' | 'down') => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: value } : m)));
  };

  const submitFeedback = () => {
    const comment = feedbackText.trim();
    if (!comment || feedbackSaving) return;
    setFeedbackSaving(true);
    setFeedbackError(null);
    void createUserFeedback({
      user_id: currentUser?.id ?? null,
      rating: feedbackType === 'helpful' ? 5 : 2,
      feedback_type: feedbackType,
      comment,
    })
      .then(() => {
        setShowFeedbackModal(false);
        setFeedbackText('');
        setFeedbackType('helpful');
      })
      .catch((err: Error) => setFeedbackError(err.message))
      .finally(() => setFeedbackSaving(false));
  };

  const handleActionPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragState.current = {
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    setPanelPosition({ x: rect.left, y: rect.top });

    const onPointerMove = (moveEvent: globalThis.PointerEvent) => {
      const deltaX = Math.abs(moveEvent.clientX - dragState.current.startX);
      const deltaY = Math.abs(moveEvent.clientY - dragState.current.startY);
      if (deltaX > 4 || deltaY > 4) {
        dragState.current.moved = true;
        setIsDragging(true);
      }

      const nextX = moveEvent.clientX - dragState.current.offsetX;
      const nextY = moveEvent.clientY - dragState.current.offsetY;
      setPanelPosition({
        x: Math.min(Math.max(8, nextX), window.innerWidth - rect.width - 8),
        y: Math.min(Math.max(8, nextY), window.innerHeight - rect.height - 8),
      });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      setIsDragging(false);
      suppressClick.current = dragState.current.moved;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <>
      <div
        className={`fixed z-[70] flex touch-none select-none flex-col gap-2 ${
          panelPosition ? '' : 'bottom-4 right-4 sm:bottom-6 sm:right-6'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={panelPosition ? { left: panelPosition.x, top: panelPosition.y } : undefined}
        onPointerDown={handleActionPointerDown}
      >
        <div className="rounded-2xl border border-outline-variant bg-white p-1.5 shadow-[0_10px_30px_rgba(26,22,77,0.18)]">
          {actionItems.map((item) => {
            if (!item.always && !isVisible) return null;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (suppressClick.current) return;
                  item.onClick();
                }}
                className="group flex w-full flex-col items-center rounded-xl px-2.5 py-2 transition-colors hover:bg-slate-50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="mt-1 text-[10px] font-bold uppercase tracking-tight text-slate-600">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {showChat && (
          <div className="pointer-events-none fixed inset-0 z-[90] flex items-end justify-end p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              className="pointer-events-auto flex h-[78vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-outline-variant bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Kaify Bot</h3>
                    <p className="text-xs opacity-80">Để bạn yên tâm hơn</p>
                  </div>
                </div>
                <button type="button" onClick={() => setShowChat(false)} className="rounded-full p-2 transition-colors hover:bg-white/10">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[88%] rounded-2xl border p-3 text-sm shadow-sm ${
                      m.role === 'assistant' ? 'border-slate-200 bg-white' : 'ml-auto border-primary/20 bg-primary text-white'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.role === 'assistant' && m.refs && (
                      <p className="mt-2 text-[11px] text-outline">Nguồn: {m.refs.join(' | ')}</p>
                    )}
                    {m.role === 'assistant' && (
                      <div className="mt-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMessageFeedback(m.id, 'up')}
                          className={`rounded-lg p-1.5 ${m.feedback === 'up' ? 'bg-emerald-100 text-emerald-700' : 'text-outline hover:bg-slate-100'}`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessageFeedback(m.id, 'down')}
                          className={`rounded-lg p-1.5 ${m.feedback === 'down' ? 'bg-red-100 text-red-700' : 'text-outline hover:bg-slate-100'}`}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={askAgent} className="flex gap-2 border-t border-slate-100 bg-white p-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  type="text"
                  placeholder="Hỏi về luật thuế hoặc cảnh báo OCR..."
                  className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none ring-primary/30 focus:ring-2"
                />
                <button type="submit" disabled={!canSend} className="rounded-xl bg-primary p-2.5 text-white disabled:opacity-50">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFeedbackModal && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
                <h3 className="text-base font-bold text-slate-800">Góp ý dành cho Scaify</h3>
                <button type="button" onClick={() => setShowFeedbackModal(false)} className="rounded-md p-1 text-slate-500 hover:bg-slate-200">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackType('helpful')}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                      feedbackType === 'helpful'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-outline-variant hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4 text-emerald-600" />
                    Hữu ích
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackType('inaccurate')}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                      feedbackType === 'inaccurate'
                        ? 'border-red-300 bg-red-50 text-red-800'
                        : 'border-outline-variant hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsDown className="h-4 w-4 text-red-600" />
                    Chưa chính xác
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Mô tả thêm góp ý của bạn..."
                  className="w-full rounded-xl bg-slate-100 px-3 py-2 text-sm outline-none ring-primary/30 focus:ring-2"
                />
                {feedbackError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {feedbackError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={submitFeedback}
                  disabled={feedbackSaving || !feedbackText.trim()}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {feedbackSaving ? 'Đang gửi...' : 'Gửi phản hồi'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
