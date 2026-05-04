import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Search,
  Filter,
  Download,
  Edit3,
  ShoppingBag,
  Music,
  Diamond,
  Store,
  ArrowRight,
  ChevronLeft,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { StatusBadge } from '../components/ui/Badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';
import { createStore, getStores } from '../api/client';
import type { AuthUser, CreateStorePayload, StoreSummary } from '../api/types';

function platformMeta(code?: string | null) {
  const c = String(code ?? '').toLowerCase();
  if (c.includes('shopee')) return { icon: ShoppingBag, color: 'text-orange-600 bg-orange-100' };
  if (c.includes('tiktok')) return { icon: Music, color: 'text-white bg-black' };
  if (c.includes('lazada')) return { icon: Diamond, color: 'text-blue-600 bg-blue-100' };
  return { icon: Store, color: 'text-primary bg-primary/10' };
}

type ShopsProps = {
  currentUser?: AuthUser | null;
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

export default function Shops({ currentUser }: ShopsProps) {
  const [shops, setShops] = useState<StoreSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateStorePayload>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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

  const updateForm = <K extends keyof CreateStorePayload>(key: K, value: CreateStorePayload[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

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
            Quản lý Cửa hàng
          </h1>
          <p className="text-sm leading-relaxed text-outline">
            Quản lý danh sách các gian hàng thương mại điện tử của bạn và đồng bộ dữ liệu.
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
                <p className="text-xs text-outline">Dữ liệu sẽ được lưu vào collection stores.</p>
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
            />
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Button variant="outline" size="md" className="flex-1 sm:flex-none">
              <Filter size={18} />
              Bộ lọc
            </Button>
            <Button variant="outline" size="md" className="flex-1 sm:flex-none">
              <Download size={18} />
              Xuất dữ liệu
            </Button>
          </div>
        </div>

        <Table bare className="min-w-[720px] rounded-none border-0 shadow-none">
          <TableHead>
            <TableRow className="bg-surface/30 hover:bg-surface/30">
              <TableHeaderCell>Tên cửa hàng</TableHeaderCell>
              <TableHeaderCell>Nền tảng</TableHeaderCell>
              <TableHeaderCell>Trạng thái</TableHeaderCell>
              <TableHeaderCell>Kỳ gần nhất</TableHeaderCell>
              <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-outline">
                  Đang tải dữ liệu cửa hàng...
                </TableCell>
              </TableRow>
            )}
            {!loading && shops.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-outline">
                  Chưa có cửa hàng trong database.
                </TableCell>
              </TableRow>
            )}
            {!loading && shops.map((shop) => {
              const meta = platformMeta(shop.platform.code);
              const PlatformIcon = meta.icon;
              return (
                <TableRow key={shop.id} className="group">
                  <TableCell>
                    <div className="font-bold text-on-surface">{shop.store_name ?? 'Chưa đặt tên shop'}</div>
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
                    <StatusBadge status="synced" />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-outline">
                    {shop.latest_period ?? 'Chưa có báo cáo'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-outline transition-all hover:bg-primary/10 hover:text-primary"
                      >
                        <Edit3 size={18} />
                      </button>
                      <Button variant="outline" size="sm" className="h-9 px-3 text-[11px]">
                        Chọn
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="text-center text-[11px] font-bold uppercase tracking-wider text-outline sm:text-left">
            Hiển thị 1–{shops.length} trên {shops.length} cửa hàng
          </p>
          <div className="flex justify-center gap-2 sm:justify-end">
            <button
              type="button"
              disabled
              className="flex size-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-outline transition-all hover:border-primary hover:text-primary disabled:opacity-50"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl bg-primary text-xs font-bold text-white shadow-md"
            >
              1
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-outline transition-all hover:border-primary hover:text-primary"
            >
              2
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-outline transition-all hover:border-primary hover:text-primary"
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
