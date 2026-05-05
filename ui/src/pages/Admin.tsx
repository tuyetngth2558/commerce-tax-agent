import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { BarChart3, BookOpen, CheckCircle2, Edit3, MessageSquareText, Plus, Save, Trash2, Users, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import {
  createAdminRagDocument,
  deleteAdminRagDocument,
  getAdminRagDocuments,
  getAdminUserFeedback,
  getAdminUserStats,
  updateAdminRagDocument,
  updateAdminUserFeedbackStatus,
} from '../api/client';
import type { AuthUser, RagDocument, RagDocumentPayload, UserFeedback, UserStatsResponse } from '../api/types';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../components/ui/Table';

type AdminSection = 'rag' | 'feedback' | 'stats';

type AdminProps = {
  currentUser?: AuthUser | null;
  section: AdminSection;
};

const EMPTY_FORM: RagDocumentPayload = {
  title: '',
  document_type: 'law',
  document_number: '',
  issued_date: null,
  effective_date: null,
  expired_date: null,
  file_url: '',
  status: 'active',
};

const SECTION_META: Record<AdminSection, { title: string; sub: string; icon: typeof BookOpen }> = {
  rag: {
    title: 'Quản lí nội dung chatbot',
    sub: 'Quản lý các tài liệu trong collection rag_documents để phục vụ kho tri thức RAG.',
    icon: BookOpen,
  },
  feedback: {
    title: 'Quản lí feedback',
    sub: 'Theo dõi và cập nhật trạng thái phản hồi người dùng từ collection user_feedback.',
    icon: MessageSquareText,
  },
  stats: {
    title: 'Thống kê người dùng',
    sub: 'Xem tổng quan tài khoản, vai trò, trạng thái và người dùng mới.',
    icon: BarChart3,
  },
};

function formatDate(value?: string | null): string {
  if (!value) return 'Chưa có';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('vi-VN');
}

function inputDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toISOString().slice(0, 10);
}

function toApiDate(value?: string | null): string | null {
  return value ? `${value}T00:00:00.000Z` : null;
}

function documentToForm(doc: RagDocument): RagDocumentPayload {
  return {
    title: doc.title ?? '',
    document_type: doc.document_type ?? 'law',
    document_number: doc.document_number ?? '',
    issued_date: inputDate(doc.issued_date),
    effective_date: inputDate(doc.effective_date),
    expired_date: inputDate(doc.expired_date),
    file_url: doc.file_url ?? '',
    status: doc.status === 'expired' || doc.status === 'draft' ? doc.status : 'active',
  };
}

function normalizeForm(form: RagDocumentPayload): RagDocumentPayload {
  return {
    title: form.title.trim(),
    document_type: form.document_type.trim() || 'law',
    document_number: form.document_number?.trim() || null,
    issued_date: toApiDate(form.issued_date),
    effective_date: toApiDate(form.effective_date),
    expired_date: toApiDate(form.expired_date),
    file_url: form.file_url?.trim() || null,
    status: form.status,
  };
}

export default function Admin({ currentUser, section }: AdminProps) {
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [feedback, setFeedback] = useState<UserFeedback[]>([]);
  const [stats, setStats] = useState<UserStatsResponse | null>(null);
  const [feedbackStatus, setFeedbackStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RagDocumentPayload>(EMPTY_FORM);

  const isAdmin = currentUser?.role === 'admin';
  const adminId = currentUser?.id ?? '';
  const meta = SECTION_META[section];
  const Icon = meta.icon;

  const loadData = () => {
    if (!isAdmin || !adminId) return;
    setLoading(true);
    setError(null);
    const request =
      section === 'rag'
        ? getAdminRagDocuments(adminId).then((data) => setDocuments(data.documents))
        : section === 'feedback'
          ? getAdminUserFeedback(adminId, feedbackStatus).then((data) => setFeedback(data.feedback))
          : getAdminUserStats(adminId).then((data) => setStats(data));
    request
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(loadData, [adminId, feedbackStatus, isAdmin, section]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const submitDocument = (event: FormEvent) => {
    event.preventDefault();
    if (!adminId || saving) return;
    setSaving(true);
    setError(null);
    const payload = normalizeForm(form);
    const request = editingId
      ? updateAdminRagDocument(adminId, editingId, payload)
      : createAdminRagDocument(adminId, payload);
    request
      .then(({ document }) => {
        setDocuments((prev) => {
          if (!editingId) return [document, ...prev];
          return prev.map((item) => (item.id === document.id ? document : item));
        });
        resetForm();
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setSaving(false));
  };

  const removeDocument = (documentId: string) => {
    if (!adminId) return;
    setSaving(true);
    deleteAdminRagDocument(adminId, documentId)
      .then(() => setDocuments((prev) => prev.filter((item) => item.id !== documentId)))
      .catch((err: Error) => setError(err.message))
      .finally(() => setSaving(false));
  };

  const changeFeedbackStatus = (feedbackId: string, nextStatus: 'new' | 'reviewed' | 'resolved' | 'archived') => {
    if (!adminId) return;
    updateAdminUserFeedbackStatus(adminId, feedbackId, nextStatus)
      .then(({ feedback: updated }) => {
        setFeedback((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      })
      .catch((err: Error) => setError(err.message));
  };

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-bold text-red-700">
        Bạn không có quyền truy cập trang này.
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon size={22} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-on-surface sm:text-3xl">{meta.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-outline">{meta.sub}</p>
          </div>
        </div>
        <Button variant="outline" size="md" className="gap-2" onClick={loadData} disabled={loading}>
          <CheckCircle2 size={16} /> Làm mới
        </Button>
      </header>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {section === 'rag' && (
        <section className="grid gap-6 xl:grid-cols-[380px_1fr]">
          <form onSubmit={submitDocument} className="space-y-4 rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-on-surface">
                {editingId ? 'Sửa tài liệu' : 'Thêm tài liệu'}
              </h2>
              {editingId && (
                <Button variant="ghost" size="sm" className="gap-1" onClick={resetForm}>
                  <X size={14} /> Hủy
                </Button>
              )}
            </div>
            <Input label="Tiêu đề" value={form.title} required onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Loại" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value })} />
              <Input label="Số văn bản" value={form.document_number ?? ''} onChange={(e) => setForm({ ...form, document_number: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Ngày ban hành" type="date" value={form.issued_date ?? ''} onChange={(e) => setForm({ ...form, issued_date: e.target.value })} />
              <Input label="Ngày hiệu lực" type="date" value={form.effective_date ?? ''} onChange={(e) => setForm({ ...form, effective_date: e.target.value })} />
            </div>
            <Input label="Ngày hết hiệu lực" type="date" value={form.expired_date ?? ''} onChange={(e) => setForm({ ...form, expired_date: e.target.value })} />
            <Input label="File URL" value={form.file_url ?? ''} onChange={(e) => setForm({ ...form, file_url: e.target.value })} />
            <label className="block space-y-1.5">
              <span className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">Trạng thái</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as RagDocumentPayload['status'] })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-white px-4 text-sm font-bold outline-none focus:border-primary focus:ring-4 focus:ring-primary/5"
              >
                <option value="active">active</option>
                <option value="draft">draft</option>
                <option value="expired">expired</option>
              </select>
            </label>
            <Button type="submit" block className="gap-2" disabled={saving || !form.title.trim()}>
              {editingId ? <Save size={16} /> : <Plus size={16} />}
              {editingId ? 'Lưu thay đổi' : 'Thêm vào RAG'}
            </Button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-outline">Đang tải tài liệu...</div>
            ) : documents.length === 0 ? (
              <div className="p-8 text-center text-sm text-outline">Chưa có tài liệu RAG.</div>
            ) : (
              <Table bare className="min-w-[820px]">
                <TableHead>
                  <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                    <TableHeaderCell>Tài liệu</TableHeaderCell>
                    <TableHeaderCell>Hiệu lực</TableHeaderCell>
                    <TableHeaderCell>Trạng thái</TableHeaderCell>
                    <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <p className="font-bold text-on-surface">{doc.title}</p>
                        <p className="mt-1 text-xs text-outline">{doc.document_type} · {doc.document_number || 'Chưa có số'}</p>
                      </TableCell>
                      <TableCell className="text-xs text-outline">
                        {formatDate(doc.effective_date)} - {formatDate(doc.expired_date)}
                      </TableCell>
                      <TableCell><Badge>{doc.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => { setEditingId(doc.id); setForm(documentToForm(doc)); }}>
                            <Edit3 size={14} />
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => removeDocument(doc.id)} disabled={saving}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </section>
      )}

      {section === 'feedback' && (
        <section className="space-y-4">
          <div className="flex justify-end">
            <select
              value={feedbackStatus}
              onChange={(e) => setFeedbackStatus(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-white px-3 text-sm font-bold outline-none"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="new">new</option>
              <option value="reviewed">reviewed</option>
              <option value="resolved">resolved</option>
              <option value="archived">archived</option>
            </select>
          </div>
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-outline">Đang tải feedback...</div>
            ) : feedback.length === 0 ? (
              <div className="p-8 text-center text-sm text-outline">Chưa có feedback.</div>
            ) : (
              <Table bare className="min-w-[860px]">
                <TableHead>
                  <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                    <TableHeaderCell>Người dùng</TableHeaderCell>
                    <TableHeaderCell>Nội dung</TableHeaderCell>
                    <TableHeaderCell>Đánh giá</TableHeaderCell>
                    <TableHeaderCell>Trạng thái</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {feedback.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <p className="font-bold text-on-surface">{item.user_name || 'Người dùng'}</p>
                        <p className="text-xs text-outline">{item.user_email || item.user_id || 'Không rõ'}</p>
                      </TableCell>
                      <TableCell className="max-w-[380px] text-sm text-on-surface">
                        <p className="line-clamp-2">{item.comment || 'Không có bình luận'}</p>
                        <p className="mt-1 text-xs text-outline">{item.feedback_type || 'general'} · {formatDate(item.created_at)}</p>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{item.rating ?? '-'}</TableCell>
                      <TableCell>
                        <select
                          value={item.status}
                          onChange={(e) => changeFeedbackStatus(item.id, e.target.value as 'new' | 'reviewed' | 'resolved' | 'archived')}
                          className="h-9 rounded-lg border border-outline-variant bg-white px-2 text-xs font-bold outline-none"
                        >
                          <option value="new">new</option>
                          <option value="reviewed">reviewed</option>
                          <option value="resolved">resolved</option>
                          <option value="archived">archived</option>
                        </select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </section>
      )}

      {section === 'stats' && (
        <section className="space-y-6">
          {loading || !stats ? (
            <div className="rounded-2xl border border-outline-variant bg-white p-8 text-center text-sm text-outline">
              Đang tải thống kê...
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
                {[
                  ['Tổng user', stats.totals.total_users],
                  ['Đang hoạt động', stats.totals.active_users],
                  ['Admin', stats.totals.admin_users],
                  ['Cửa hàng', stats.totals.stores],
                  ['Tài liệu RAG', stats.totals.rag_documents],
                  ['Feedback', stats.totals.feedback],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-widest text-outline">{label}</p>
                    <p className="mt-3 font-display text-3xl font-black text-primary">{value}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
                <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2 font-display font-bold text-on-surface">
                    <Users size={18} /> Phân bổ tài khoản
                  </div>
                  <div className="space-y-3 text-sm">
                    {Object.entries(stats.role_counts).map(([role, count]) => (
                      <div key={role} className="flex items-center justify-between">
                        <span className="font-bold text-outline">{role}</span>
                        <Badge>{count}</Badge>
                      </div>
                    ))}
                    {Object.entries(stats.status_counts).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <span className="font-bold text-outline">{status}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
                  <Table bare className="min-w-[680px]">
                    <TableHead>
                      <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                        <TableHeaderCell>User mới</TableHeaderCell>
                        <TableHeaderCell>Role</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell className="text-right">Ngày tạo</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {stats.recent_users.map((user) => (
                        <TableRow key={user._id}>
                          <TableCell>
                            <p className="font-bold text-on-surface">{user.full_name || 'Chưa có tên'}</p>
                            <p className="text-xs text-outline">{user.email}</p>
                          </TableCell>
                          <TableCell><Badge>{user.role || 'user'}</Badge></TableCell>
                          <TableCell><Badge variant="outline">{user.status || 'unknown'}</Badge></TableCell>
                          <TableCell className="text-right text-xs text-outline">{formatDate(user.created_at)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </motion.div>
  );
}
