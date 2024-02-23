/**
 * One figure of a dashboard: a label, the value in large type and an
 * optional hint or icon. The label and value are a description list pair,
 * so screen readers read "Students: 120".
 */
const StatCard = ({ label, value, hint, icon }) => (
  <div className="bg-surface p-5 rounded-lg shadow-md flex items-center justify-between gap-4">
    <dl>
      <dt className="text-sm font-semibold text-gray">{label}</dt>
      <dd className="mt-2 text-3xl font-bold text-primary">{value ?? "–"}</dd>
      {hint && <dd className="mt-1 text-sm text-gray">{hint}</dd>}
    </dl>
    {icon && <img src={icon} className="w-[52px] h-[52px]" alt="" />}
  </div>
);

export default StatCard;
