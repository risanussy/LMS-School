import { Icon } from "./Icon";

export type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data yang sesuai tidak ditemukan atau belum ditambahkan.",
  toolbar,
  footer,
}: Props<T>) {
  return (
    <div className="soft-panel overflow-hidden rounded-2xl">
      {toolbar ? (
        <div className="border-b border-line/80 bg-white/70 px-4 py-3.5">
          {toolbar}
        </div>
      ) : null}

      <div className="relative overflow-x-auto">
        {loading ? (
          <div className="divide-y divide-line/60 bg-white/60">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 px-4 py-3.5">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="h-4 flex-1 animate-pulse rounded-md bg-sand/70"
                  />
                ))}
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 bg-white/50 px-6 py-12 text-center">
            <div className="rounded-2xl bg-foam p-3 text-sea">
              <Icon icon="solar:inbox-line-bold-duotone" width={28} height={28} />
            </div>
            <p className="font-display text-base font-semibold text-ink">
              {emptyTitle}
            </p>
            <p className="max-w-sm text-xs text-muted">{emptyDescription}</p>
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="bg-foam/80 text-xs uppercase tracking-wider text-muted">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 font-semibold ${col.className ?? ""}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 bg-white/60">
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="transition-colors hover:bg-[#EAF3FD]/60/45"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle text-ink ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {footer ? (
        <div className="border-t border-line/80 bg-white/70 px-4 py-3">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
