/**
 * A labelled progress bar: "3 of 7 finished" above a bar filled to
 * `percent`. Screen readers get the label and the value of the progressbar.
 */
const ProgressBar = ({ percent = 0, label, className = "" }) => {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className={className}>
      {label && (
        <p className="flex justify-between gap-2 text-sm text-gray">
          <span>{label}</span>
          <span aria-hidden="true">{value}%</span>
        </p>
      )}
      <div
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="mt-1 h-2 w-full overflow-hidden rounded bg-gray4"
      >
        <div
          className="h-2 rounded bg-[#57D9A3] transition-[width]"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
