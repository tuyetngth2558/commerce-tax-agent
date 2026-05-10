import { motion } from 'motion/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Edit3,
  ShoppingBag,
  Music,
  Diamond,
  Store,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/Badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../components/ui/Table';
import { createStore, getStores } from '../../api/client';
import type { AuthUser, CreateStorePayload, StoreSummary } from '../../api/types';

function platformMeta(code?: string | null) {
  const c = String(code ?? '').toLowerCase();
  if (c.includes('shopee')) return { icon: ShoppingBag, color: 'text-orange-600 bg-orange-100' };
  if (c.includes('tiktok')) return { icon: Music, color: 'text-white bg-black' };
  if (c.includes('lazada')) return { icon: Diamond, color: 'text-blue-600 bg-blue-100' };
  return { icon: Store, color: 'text-primary bg-primary/10' };
}

type ShopsProps = {
  currentUser?: AuthUser | null;
  onNavigate?: (id: string, search?: string) => void;
};

const emptyForm: CreateStorePayload = {
  user_id: null,
  platform_code: 'shopee',
  platform_name: 'Shopee',
  store_name: '',
  store_code: '',
  tax_code: '',
  business_type: 'individual',
};

export default function Shops({ currentUser, onNavigate }: ShopsProps) {
  const [searchParams] = useSearchParams();
  const [shops, setShops] = useState<StoreSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateStorePayload>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [activeShopId, setActiveShopId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('scaify_active_store_id') ?? '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    const sid = searchParams.get('store_id');
    if (sid) setActiveShopId(sid);
  }, [searchParams]);

  const loadStores = () => {
    let alive = true;
    void getStores(currentUser?.id)
      .then((data) => {
        if (alive) setShops(data.stores);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  };

  useEffect(() => {
    return loadStores();
  }, [currentUser?.id]);

  useEffect(() => {
    try {
      if (activeShopId) window.localStorage.setItem('scaify_active_store_id', activeShopId);
      else window.localStorage.removeItem('scaify_active_store_id');
    } catch {
      // ignore
    }
  }, [activeShopId]);

  const updateForm = <K extends keyof CreateStorePayload>(key: K, value: CreateStorePayload[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter((s) => {
      const name = (s.store_name ?? '').toLowerCase();
      const code = (s.store_code ?? '').toLowerCase();
      const platformName = (s.platform?.name ?? '').toLowerCase();
      const platformCode = (s.platform?.code ?? '').toLowerCase();
      return (
        name.includes(q) ||
        code.includes(q) ||
        platformName.includes(q) ||
        platformCode.includes(q)
      );
    });
  }, [shops, query]);

  function shopAlertCount(shop: StoreSummary): number {
    const est = shop.latest_estimation as Record<string, unknown> | null | undefined;
    const cd = est?.calculation_detail as Record<string, unknown> | null | undefined;
    const dash = (cd?.dashboard ?? {}) as Record<string, unknown>;
    const v = Number(dash.alerts_count ?? 0);
    if (Number.isFinite(v) && v >= 0) return v;
    const alerts = cd?.alerts;
    return Array.isArray(alerts) ? alerts.length : 0;
  }

  function shopHasWithholdingDoc(shop: StoreSummary): boolean {
    const est = shop.latest_estimation as Record<string, unknown> | null | undefined;
    const cd = est?.calculation_detail as Record<string, unknown> | null | undefined;
    const ocrRef = (cd?.ocr_ref ?? {}) as Record<string, unknown>;
    const docNo = String(ocrRef.document_no ?? '').trim();
    return docNo.length > 0 && docNo !== 'N/A';
  }

  function shopReconBadge(shop: StoreSummary): { status: 'synced' | 'processing' | 'error'; label: string } {
    const est = shop.latest_estimation as Record<string, unknown> | null | undefined;
    const report = shop.latest_report as Record<string, unknown> | null | undefined;
    const hasAnyData = Boolean(est) || Boolean(report);
    if (!hasAnyData) return { status: 'processing', label: 'Đang chờ xử lý' };

    const alerts = shopAlertCount(shop);
    const hasDoc = shopHasWithholdingDoc(shop);
    if (!hasDoc) return { status: 'error', label: 'Thiếu chứng cứ' };
    if (alerts > 0) return { status: 'processing', label: 'Cần xác nhận' };
    return { status: 'synced', label: 'Đã đối soát' };
  }

  function shopDocumentBadge(shop: StoreSummary): { status: 'synced' | 'processing' | 'error'; label: string } {
    const hasDoc = shopHasWithholdingDoc(shop);
    return hasDoc ? { status: 'synced', label: 'Đã có chứng cứ' } : { status: 'error', label: 'Thiếu chứng cứ' };
  }

  const submitStore = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        ...form,
        user_id: currentUser?.id ?? null,
      };
      const response = await createStore(payload);
      setShops((current) => [response.store, ...current]);
      setForm(emptyForm);
      setShowCreate(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể thêm shop.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mb-2 font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Danh mục shop đang kiểm soát
          </h1>
          <p className="text-sm leading-relaxed text-outline">
            Theo dõi kỳ gần nhất, trạng thái đối soát, cảnh báo và chứng cứ theo từng shop.
          </p>
          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
        <Button className="w-full sm:w-auto" onClick={() => setShowCreate(true)}>Thêm shop</Button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-outline-variant bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-primary">Thêm shop</h2>
                <p className="text-xs text-outline">Dùng để gắn dữ liệu upload và báo cáo theo từng shop.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-2 text-outline hover:bg-surface hover:text-primary"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <form className="space-y-5 p-5" onSubmit={submitStore}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Tên shop"
                  name="store_name"
                  value={form.store_name}
                  onChange={(e) => updateForm('store_name', e.target.value)}
                  required
                />
                <Input
                  label="Mã shop"
                  name="store_code"
                  value={form.store_code}
                  onChange={(e) => updateForm('store_code', e.target.value)}
                  required
                />
                <Input
                  label="Mã số thuế"
                  name="tax_code"
                  value={form.tax_code ?? ''}
                  onChange={(e) => updateForm('tax_code', e.target.value)}
                />
                <div className="space-y-1.5">
                  <label className="ml-1 font-display text-[10px] font-bold uppercase tracking-widest text-outline">
                    Loại hình kinh doanh
                  </label>
                  <select
                    value={form.business_type}
                    onChange={(e) => updateForm('business_type', e.target.value as CreateStorePayload['business_type'])}
                    className="min-h-11 w-full rounded-xl border border-outline-variant bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/5"
                  >
                    <option value="individual">Cá nhân / Hộ kinh doanh</option>
                    <option value="company">Công ty</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="ml-1 font-display text-[10px] font-bold uppercase tracking-widest text-outline">
                    Nền tảng
                  </label>
                  <select
                    value={form.platform_code}
                    onChange={(e) => {
                      const selected = e.target.selectedOptions[0];
                      updateForm('platform_code', e.target.value);
                      updateForm('platform_name', selected.label);
                    }}
                    className="min-h-11 w-full rounded-xl border border-outline-variant bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/5"
                  >
                    <option value="shopee">Shopee</option>
                    <option value="tiktok">TikTok Shop</option>
                    <option value="lazada">Lazada</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
                <Input
                  label="Tên nền tảng"
                  name="platform_name"
                  value={form.platform_name}
                  onChange={(e) => updateForm('platform_name', e.target.value)}
                  required
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-outline-variant pt-5 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu shop'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex min-h-[400px] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm sm:rounded-3xl sm:min-h-[500px]">
        <div className="flex flex-col gap-4 border-b border-outline-variant bg-surface/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="w-full md:max-w-md">
            <Input
              type="search"
              placeholder="Tìm kiếm shop..."
              leftIcon={<Search className="text-outline" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="text-xs text-outline">
            {activeShopId ? 'Shop mặc định cho Upload: ' : 'Chưa chọn shop mặc định cho Upload.'}
            {activeShopId && (
              <span className="ml-1 font-mono text-[11px] text-outline">
                ({activeShopId.slice(0, 8)}…)
              </span>
            )}
          </div>
        </div>

        <Table bare className="min-w-[720px] rounded-none border-0 shadow-none">
          <TableHead>
            <TableRow className="bg-surface/30 hover:bg-surface/30">
              <TableHeaderCell>Tên cửa hàng</TableHeaderCell>
              <TableHeaderCell>Nền tảng</TableHeaderCell>
              <TableHeaderCell>Trạng thái đối soát</TableHeaderCell>
              <TableHeaderCell>Cảnh báo</TableHeaderCell>
              <TableHeaderCell>Chứng từ</TableHeaderCell>
              <TableHeaderCell>Kỳ gần nhất</TableHeaderCell>
              <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-outline">
                  Đang tải dữ liệu cửa hàng...
                </TableCell>
              </TableRow>
            )}
            {!loading && filteredShops.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-outline">
                  {shops.length === 0
                    ? 'Chưa có shop nào. Bấm “Thêm shop” để bắt đầu.'
                    : 'Không tìm thấy shop phù hợp với từ khóa.'}
                </TableCell>
              </TableRow>
            )}
            {!loading && filteredShops.map((shop) => {
              const meta = platformMeta(shop.platform.code);
              const PlatformIcon = meta.icon;
              const recon = shopReconBadge(shop);
              const doc = shopDocumentBadge(shop);
              const alerts = shopAlertCount(shop);
              const isActive = activeShopId === shop.id;
              return (
                <TableRow key={shop.id} className="group">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="font-bold text-on-surface">{shop.store_name ?? 'Chưa đặt tên shop'}</div>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          <CheckCircle2 className="size-3.5" /> Đang chọn
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] uppercase tracking-tighter text-outline">
                      ID: {shop.store_code ?? shop.id}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex size-8 items-center justify-center rounded-lg ${meta.color}`}
                      >
                        <PlatformIcon size={16} />
                      </div>
                      <span className="font-medium">{shop.platform.name ?? 'Chưa có nền tảng'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={recon.status} label={recon.label} />
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {alerts}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={doc.status} label={doc.label} />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-outline">
                    {shop.latest_period ?? 'Chưa có báo cáo'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-outline transition-all hover:bg-primary/10 hover:text-primary"
                        title="(Sắp có) Chỉnh sửa thông tin shop"
                      >
                        <Edit3 size={18} />
                      </button>
                      <Button
                        variant="primary"
                        size="sm"
                        className="h-9 px-3 text-[11px]"
                        onClick={() => {
                          setActiveShopId(shop.id);
                          onNavigate?.('upload');
                        }}
                      >
                        Đối soát ngay
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <div className="flex items-center justify-between border-t border-outline-variant bg-surface/30 p-4 text-[11px] font-bold uppercase tracking-wider text-outline sm:p-6">
          <span>
            Hiển thị {filteredShops.length} / {shops.length} shop
          </span>
          {query.trim() && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-primary hover:underline"
            >
              Xóa tìm kiếm
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
