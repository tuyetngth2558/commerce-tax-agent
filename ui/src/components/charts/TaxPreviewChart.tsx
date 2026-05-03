/**
 * TaxPreviewChart — Mode A (single shop)
 * Trả lời câu hỏi: "Thuế kỳ này là bao nhiêu?"
 */
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatVnd } from '../../lib/format';

interface TaxPreviewChartProps {
  gtgt: number;
  tncn: number;
  withheldGtgt?: number;
  withheldTncn?: number;
}

export default function TaxPreviewChart({
  gtgt,
  tncn,
  withheldGtgt = 0,
  withheldTncn = 0,
}: TaxPreviewChartProps) {
  const data = [
    {
      name: 'GTGT',
      preview: gtgt,
      khauTru: withheldGtgt,
      color: 'hsl(262 83% 58%)',
    },
    {
      name: 'TNCN',
      preview: tncn,
      khauTru: withheldTncn,
      color: 'hsl(220 70% 55%)',
    },
  ];

  const total = gtgt + tncn;
  const totalWithheld = withheldGtgt + withheldTncn;
  const remaining = Math.max(0, total - totalWithheld);

  return (
    <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-outline">
            Tax Preview (ước tính)
          </p>
          <p className="mt-1 font-display text-xl font-bold text-on-surface">
            {formatVnd(total)}
          </p>
          {totalWithheld > 0 && (
            <p className="mt-0.5 text-[11px] text-outline">
              Còn lại sau khấu trừ:{' '}
              <span className="font-bold text-primary">{formatVnd(remaining)}</span>
            </p>
          )}
        </div>
        <span className="mt-1 shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-700">
          Ước tính
        </span>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 8, left: 8, bottom: 0 }}
          barCategoryGap="30%"
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
          <XAxis
            type="number"
            tickFormatter={(v: number) =>
              v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${v}`
            }
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12, fontWeight: 700, fill: '#374151' }}
            axisLine={false}
            tickLine={false}
            width={36}
          />
          <Tooltip
            formatter={(value: number) => [formatVnd(value), '']}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e5e7eb',
              fontSize: 12,
            }}
          />
          <Bar dataKey="preview" name="Ước tính" radius={[0, 6, 6, 0]}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
          {totalWithheld > 0 && (
            <Bar
              dataKey="khauTru"
              name="Đã khấu trừ"
              fill="#d1d5db"
              radius={[0, 6, 6, 0]}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
