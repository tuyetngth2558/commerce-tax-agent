import { motion } from 'motion/react';
import {
  Search,
  Filter,
  Download,
  Edit3,
  ShoppingBag,
  Music,
  Diamond,
  ArrowRight,
  ChevronLeft,
} from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { StatusBadge } from './ui/Badge';
import type { SyncStatus } from '../types/status';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from './ui/Table';

const shops: {
  id: string;
  name: string;
  platform: string;
  status: SyncStatus;
  period: string;
  icon: typeof ShoppingBag;
  color: string;
}[] = [
  {
    id: 'SHO-482921',
    name: 'Nordic Trends PH',
    platform: 'Shopee',
    status: 'synced',
    period: 'Oct 2023',
    icon: ShoppingBag,
    color: 'text-orange-600 bg-orange-100',
  },
  {
    id: 'TTK-992011',
    name: 'GadgetMaster VN',
    platform: 'TikTok',
    status: 'processing',
    period: 'Sep 2023',
    icon: Music,
    color: 'text-white bg-black',
  },
  {
    id: 'LAZ-221044',
    name: 'Elegance MY',
    platform: 'Lazada',
    status: 'synced',
    period: 'Oct 2023',
    icon: Diamond,
    color: 'text-blue-600 bg-blue-100',
  },
  {
    id: 'SHO-772109',
    name: 'HomeDecor SG',
    platform: 'Shopee',
    status: 'error',
    period: 'Aug 2023',
    icon: ShoppingBag,
    color: 'text-orange-600 bg-orange-100',
  },
];

export default function Shops() {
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
          <p className="text-sm text-outline sm:text-base">
            Quản lý các thực thể xuyên biên giới và vai trò truy cập của nhóm.
          </p>
          <p className="mt-2 text-xs text-amber-800/90">
            Minh họa giao diện — chưa có API cửa hàng; dữ liệu thật nằm ở phiên xử lý (Tải dữ liệu / Lịch sử).
          </p>
        </div>
        <Button className="w-full sm:w-auto">Thêm shop</Button>
      </div>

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
            {shops.map((shop) => {
              const PlatformIcon = shop.icon;
              return (
                <TableRow key={shop.id} className="group">
                  <TableCell>
                    <div className="font-bold text-on-surface">{shop.name}</div>
                    <div className="font-mono text-[11px] uppercase tracking-tighter text-outline">
                      ID: {shop.id}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex size-8 items-center justify-center rounded-lg ${shop.color}`}
                      >
                        <PlatformIcon size={16} />
                      </div>
                      <span className="font-medium">{shop.platform}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={shop.status} />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-outline">
                    {shop.period}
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
