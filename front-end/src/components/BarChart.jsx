import "chart.js/auto"; // registers every chart type and scale
import { Bar } from "react-chartjs-2";
import ChartFigure from "./dashboard/ChartFigure";

const TITLE = "Student accounts by class";

const options = {
  maintainAspectRatio: false,
  plugins: { legend: { display: true, position: "top" } },
  scales: {
    x: { stacked: true, grid: { display: false } },
    y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } },
  },
};

/**
 * Activated and not yet activated student accounts of each class, from the
 * server's `classes` figures ({ name, specialty, students, verified }).
 */
const BarChart = ({ classes = [], className = "" }) => {
  const labels = classes.map((cls) => `${cls.name} ${cls.specialty}`);
  const active = classes.map((cls) => cls.verified);
  const inactive = classes.map((cls) => cls.students - cls.verified);
  const data = {
    labels,
    datasets: [
      { label: "Activated", data: active, backgroundColor: "#2E86FB", maxBarThickness: 48 },
      {
        label: "Not activated yet",
        data: inactive,
        backgroundColor: "#FFD700",
        maxBarThickness: 48,
      },
    ],
  };

  return (
    <ChartFigure
      title={TITLE}
      className={className}
      columns={["Class", "Activated", "Not activated yet"]}
      rows={labels.map((label, i) => [label, active[i], inactive[i]])}
    >
      {(a11y) => <Bar data={data} options={options} {...a11y} />}
    </ChartFigure>
  );
};

export default BarChart;
