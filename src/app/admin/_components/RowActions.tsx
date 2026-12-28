"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

type Props = {
  view?: boolean;
  edit?: boolean;
  remove?: boolean;
  disabled?: boolean;
  viewHref?: string;
  editHref?: string;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

const base =
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

export function RowActions({
  view = false,
  edit = true,
  remove = true,
  disabled = false,
  viewHref,
  editHref,
  onView,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="inline-flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
      {view ? (
        viewHref && !disabled ? (
          <Link
            href={viewHref}
            className={`${base} bg-foam text-sea hover:bg-[#126AC8] hover:text-white`}
          >
            <Icon icon="solar:eye-bold-duotone" width={14} height={14} />
            Lihat
          </Link>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onView}
            className={`${base} bg-foam text-sea hover:bg-[#126AC8] hover:text-white`}
          >
            <Icon icon="solar:eye-bold-duotone" width={14} height={14} />
            Lihat
          </button>
        )
      ) : null}
      {edit ? (
        editHref && !disabled ? (
          <Link
            href={editHref}
            className={`${base} bg-accent/15 text-accent-deep hover:bg-accent/25`}
          >
            <Icon icon="solar:pen-bold-duotone" width={14} height={14} />
            Ubah
          </Link>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onEdit}
            className={`${base} bg-accent/15 text-accent-deep hover:bg-accent/25`}
          >
            <Icon icon="solar:pen-bold-duotone" width={14} height={14} />
            Ubah
          </button>
        )
      ) : null}
      {remove ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onDelete}
          className={`${base} bg-danger/10 text-danger hover:bg-danger/20`}
        >
          <Icon icon="solar:trash-bin-trash-bold-duotone" width={14} height={14} />
          Hapus
        </button>
      ) : null}
    </div>
  );
}
