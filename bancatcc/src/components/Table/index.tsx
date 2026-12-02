import type { ReactNode } from 'react';

export interface Column<T> {
  header: string;
  render: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode;
  rowClassName?: (item: T) => string;
  emptyMessage?: string;
}

export function Table<T extends { id: number }>({
  columns,
  data,
  renderActions,
  rowClassName,
  emptyMessage = 'Nenhum registro encontrado.',
}: TableProps<T>) {
  const qtdColunas = columns.length + (renderActions ? 1 : 0);

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.header}>{col.header}</th>
            ))}
            {renderActions && <th className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={qtdColunas} className="text-center text-muted py-4">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item.id} className={rowClassName ? rowClassName(item) : undefined}>
                {columns.map((col) => (
                  <td key={col.header}>{col.render(item)}</td>
                ))}
                {renderActions && (
                  <td className="text-end text-nowrap">{renderActions(item)}</td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
