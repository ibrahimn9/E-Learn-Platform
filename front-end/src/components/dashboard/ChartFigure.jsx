import { useId } from "react";
import { Chart } from "chart.js";
import { useTranslation } from "react-i18next";
import useTheme from "../../hooks/useTheme";

// a canvas does not read CSS: the labels and grid lines of each theme
const CHART_COLORS = {
  light: { text: "#666666", grid: "rgba(0, 0, 0, 0.1)" },
  dark: { text: "#CBD5E1", grid: "rgba(255, 255, 255, 0.12)" },
};

/**
 * A chart and, for screen readers, the same numbers in a table: the canvas
 * is only a picture. `rows` are [label, ...values] in the order of `columns`.
 */
const ChartFigure = ({ title, columns, rows, className = "", children }) => {
  const { t } = useTranslation();
  const tableId = useId();
  const { theme } = useTheme();
  Chart.defaults.color = CHART_COLORS[theme].text;
  Chart.defaults.borderColor = CHART_COLORS[theme].grid;
  return (
    <figure className={`bg-surface rounded-lg shadow-md p-4 ${className}`}>
      <figcaption className="text-primary font-semibold">{title}</figcaption>
      {/* drawn again when the theme changes */}
      <div key={theme} className="mt-2 h-[260px]">
        {children({
          role: "img",
          "aria-label": t("{{title}}. The figures follow in a table.", { title }),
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
