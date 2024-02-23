import { useId } from "react";

/**
 * A chart and, for screen readers, the same numbers in a table: the canvas
 * is only a picture. `rows` are [label, ...values] in the order of `columns`.
 */
const ChartFigure = ({ title, columns, rows, className = "", children }) => {
  const tableId = useId();
  return (
    <figure className={`bg-surface rounded-lg shadow-md p-4 ${className}`}>
      <figcaption className="text-primary font-semibold">{title}</figcaption>
      <div className="mt-2 h-[260px]">
        {children({
          role: "img",
          "aria-label": `${title}. The figures follow in a table.`,
          "aria-describedby": tableId,
        })}
      </div>
      <table id={tableId} className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {values.map((value, index) => (
                <td key={columns[index + 1]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

export default ChartFigure;
