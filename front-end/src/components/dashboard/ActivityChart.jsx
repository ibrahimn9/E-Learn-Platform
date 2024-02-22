import "chart.js/auto";
import { Line } from "react-chartjs-2";
import ChartFigure from "./ChartFigure";
import { weekLabel } from "../../utils/datetime";

const TITLE = "Activity of the last weeks";

const options = {
  maintainAspectRatio: false,
  plugins: { legend: { display: true, position: "top" } },
  scales: {
    x: { grid: { display: false } },
    y: { beginAtZero: true, ticks: { precision: 0 } },
  },
};

/** Quizzes taken and work handed in, week by week ({ week, quizzes, submissions }). */
const ActivityChart = ({ activity = [], className = "" }) => {
  const labels = activity.map((row) => weekLabel(row.week));
  const data = {
    labels,
    datasets: [
      {
        label: "Quizzes taken",
        data: activity.map((row) => row.quizzes),
        borderColor: "#2E86FB",
        backgroundColor: "#2E86FB",
        tension: 0.3,
      },
      {
        label: "Work handed in",
        data: activity.map((row) => row.submissions),
        borderColor: "#36B37E",
        backgroundColor: "#36B37E",
        tension: 0.3,
      },
    ],
  };

  return (
    <ChartFigure
      title={TITLE}
      className={className}
      columns={["Week of", "Quizzes taken", "Work handed in"]}
      rows={activity.map((row, i) => [labels[i], row.quizzes, row.submissions])}
    >
      {(a11y) => <Line data={data} options={options} {...a11y} />}
    </ChartFigure>
  );
};

export default ActivityChart;
