import { useId } from "react";
import "chart.js/auto"; // registers every chart type and scale
import { Bar } from "react-chartjs-2";

import { useClasses, useCohorts } from "../queries";

const TITLE = "Active and inactive accounts by year";

const BarChart = ({ users }) => {
  const tableId = useId();
  const cohorts = useCohorts().data ?? [];
  const classes = useClasses().data ?? [];
  const classLevels = [...new Set(classes.map((cls) => cls.name))];
  const filterActiveStudentsByCohort = (cohortName) =>
    users
      ?.filter((user) => user.role === "student")
      .filter(
        (student) =>
          cohorts.find((cohort) => cohort.id === student.cohortId)?.name === cohortName &&
          student.isVerified === 1
      );

  const filterInactiveStudentsByCohort = (cohortName) =>
    users
      ?.filter((user) => user.role === "student")
      .filter(
        (student) =>
          cohorts.find((cohort) => cohort.id === student.cohortId)?.name === cohortName &&
          student.isVerified !== 1
      );

  // Data for active accounts
  const activeData = {
    label: "Active Accounts",
    // one bar per class level, then the teachers: the values line up with labels
    data: [
      ...classLevels.map((level) => filterActiveStudentsByCohort(level).length),
      users?.filter((user) => user.role === "teacher" && user.isVerified === 1).length,
    ],
    backgroundColor: "#2E86FB",
    hoverBackgroundColor: "#4F46E5",
    borderWidth: 1,
    barPercentage: 0.3,
    categoryPercentage: 0.8,
  };

  // Data for inactive accounts
  const inactiveData = {
    label: "Inactive Accounts",
    // one bar per class level, then the teachers: the values line up with labels
    data: [
      ...classLevels.map((level) => filterInactiveStudentsByCohort(level).length),
      users?.filter((user) => user.role === "teacher" && user.isVerified === 0).length,
    ],
    backgroundColor: "#FFD700",
    hoverBackgroundColor: "#FFA500",
    borderWidth: 1,
    barPercentage: 0.3,
    categoryPercentage: 0.8,
  };

  // Chart data
  const data = {
    labels: [...classLevels, "Teachers"],
    datasets: [activeData, inactiveData],
  };

  // Chart options
  const options = {
    plugins: {
      legend: {
        display: true,
        position: "top",
      },
      title: {
        display: true,
        text: TITLE,
        font: {
          size: 14,
          weight: "bold",
        },
        textAlign: "start",
        color: "#1C1C1C",
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          display: false,
        },
      },
    },
    layout: {
      padding: {
        right: 0, // Adjust the padding between the right edge of the chart and the end of the last bar
      },
    },
    indexAxis: "x", // Indicates labels are on the x-axis
  };

  return (
    <div className="text-center sm:col-span-3">
      <div className="rounded-lg overflow-hidden max-h-[450px] shadow-md bg-white px-6 py-2">
        {/* the canvas is a picture: the same numbers are in a table for screen readers */}
        <Bar
          data={data}
          options={options}
          role="img"
          aria-label={`Bar chart: ${TITLE.toLowerCase()}. The figures follow in a table.`}
          aria-describedby={tableId}
        />
        <table id={tableId} className="sr-only">
          <caption>{TITLE}</caption>
          <thead>
            <tr>
              <th scope="col">Group</th>
              <th scope="col">{activeData.label}</th>
              <th scope="col">{inactiveData.label}</th>
            </tr>
          </thead>
          <tbody>
            {data.labels.map((label, index) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{activeData.data[index]}</td>
                <td>{inactiveData.data[index]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BarChart;
