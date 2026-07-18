import React, { useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnDef,
  flexRender,
  SortingState,
} from "@tanstack/react-table";
import { AlertTriangle, XCircle, CheckCircle, EyeOff, Search, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { SubtitleItem } from "../types";

interface SubtitleTableProps {
  items: SubtitleItem[];
  selectedId: string | null;
  onSelectRow: (item: SubtitleItem) => void;
  onToggleStatus: (id: string) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  isAssFile: boolean;
}

export const SubtitleTable: React.FC<SubtitleTableProps> = ({
  items,
  selectedId,
  onSelectRow,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
  isAssFile,
}) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageSize, setPageSize] = useState(100);

  const columns = useMemo<ColumnDef<SubtitleItem>[]>(() => {
    const cols: ColumnDef<SubtitleItem>[] = [
      {
        id: "select",
        header: "",
        cell: ({ row }) => {
          const item = row.original;
          const isChecked = item.status === "confirmed_sign" || item.status === "suspected";
          return (
            <input
              type="checkbox"
              checked={isChecked}
              onChange={() => onToggleStatus(item.id)}
              className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 cursor-pointer h-4 w-4"
              onClick={(e) => e.stopPropagation()} // Stop row selection on checkbox click
            />
          );
        },
      },
      {
        accessorKey: "startTime",
        header: "Start",
        cell: ({ getValue }) => <span className="font-mono-sm text-mono-sm">{getValue() as string}</span>,
      },
      {
        accessorKey: "endTime",
        header: "End",
        cell: ({ getValue }) => <span className="font-mono-sm text-mono-sm">{getValue() as string}</span>,
      },
    ];

    if (isAssFile) {
      cols.push(
        {
          accessorKey: "style",
          header: "Style",
          cell: ({ getValue }) => <span className="font-mono-sm text-mono-sm opacity-75">{getValue() as string}</span>,
        },
        {
          accessorKey: "actor",
          header: "Actor",
          cell: ({ getValue }) => <span className="font-body-sm text-body-sm">{getValue() as string}</span>,
        }
      );
    }

    cols.push(
      {
        accessorKey: "content",
        header: "Content",
        cell: ({ getValue }) => <span className="font-body-md text-body-md whitespace-pre-wrap">{getValue() as string}</span>,
      },
      {
        id: "status-indicator",
        header: "",
        cell: ({ row }) => {
          const item = row.original;
          switch (item.status) {
            case "confirmed_sign":
              return <span title="Confirmed Sign / Removed"><XCircle size={16} className="text-error" /></span>;
            case "suspected":
              return <span title="Suspected Sign"><AlertTriangle size={16} className="text-tertiary" /></span>;
            case "ignored":
              return <span title="Ignored"><EyeOff size={16} className="text-on-surface-variant opacity-40" /></span>;
            default:
              return <span title="Normal"><CheckCircle size={16} className="text-emerald-500 opacity-20" /></span>;
          }
        },
      },
      {
        id: "row-actions",
        header: "",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
              {item.status === "suspected" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onConfirmRow(item.id);
                  }}
                  className="p-1 hover:bg-surface-container-high rounded text-emerald-400"
                  title="Confirm Sign"
                >
                  <Check size={14} />
                </button>
              )}
              {(item.status === "suspected" || item.status === "confirmed_sign") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onIgnoreRow(item.id);
                  }}
                  className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant"
                  title="Dismiss/Ignore"
                >
                  <EyeOff size={14} />
                </button>
              )}
            </div>
          );
        },
      }
    );

    return cols;
  }, [isAssFile, onToggleStatus, onConfirmRow, onIgnoreRow]);

  const table = useReactTable({
    data: items,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // Sync pageSize with state
  React.useEffect(() => {
    table.setPageSize(pageSize);
  }, [pageSize, table]);

  return (
    <section className="flex-1 overflow-hidden flex flex-col bg-background">
      {/* Table Search & Toolbar */}
      <div className="p-3 border-b border-outline-variant bg-surface-container-low flex justify-between items-center select-none">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant opacity-60" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search subtitles, actor, or style..."
            className="w-full pl-9 pr-4 py-1.5 bg-surface-container-lowest border border-outline-variant rounded font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 text-body-sm font-body-sm text-on-surface-variant">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="bg-surface-container-lowest border border-outline-variant rounded px-1.5 py-1 focus:outline-none"
          >
            {[50, 100, 200, 500].map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Subtitle Table list */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full border-collapse text-left select-none">
          <thead className="sticky top-0 bg-surface-container-low z-20 border-b border-outline-variant">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    className="px-cell-padding-x py-2 font-label-caps text-label-caps text-on-surface-variant cursor-pointer hover:text-primary transition-colors"
                    onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === "asc" && " ▴"}
                      {header.column.getIsSorted() === "desc" && " ▾"}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {table.getRowModel().rows.map(row => {
              const item = row.original;
              const isSelected = item.id === selectedId;

              // Compute row class based on status and selection
              let rowClass = "hover:bg-surface-container-high transition-colors group cursor-pointer ";
              if (item.status === "confirmed_sign") {
                rowClass += "bg-error-container/20 border-l-4 border-error text-error ";
              } else if (item.status === "suspected") {
                rowClass += "bg-on-tertiary-fixed-variant/10 border-l-4 border-tertiary text-tertiary ";
              } else if (item.status === "ignored") {
                rowClass += "opacity-40 grayscale ";
              } else {
                rowClass += "text-on-background ";
              }

              if (isSelected) {
                rowClass += "bg-surface-variant/80 border-l-2 border-primary ring-1 ring-primary/50 ";
              }

              return (
                <tr
                  key={row.id}
                  className={rowClass}
                  onClick={() => onSelectRow(item)}
                >
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-cell-padding-x py-2 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-on-surface-variant opacity-60 font-body-md">
                  No subtitle events match search filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-3 border-t border-outline-variant bg-surface-container-low flex justify-between items-center select-none text-body-sm font-body-sm text-on-surface-variant">
        <div>
          Showing {table.getState().pagination.pageIndex * pageSize + 1} to{" "}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * pageSize,
            table.getFilteredRowModel().rows.length
          )}{" "}
          of {table.getFilteredRowModel().rows.length} lines
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1.5 bg-surface-container-lowest border border-outline-variant rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-high transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1.5 bg-surface-container-lowest border border-outline-variant rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-high transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
