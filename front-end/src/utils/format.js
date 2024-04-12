/** Video length for display: 75 -> "1:15", 3725 -> "1:02:05"; "" when unknown. */
export const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) return "";
  const total = Math.max(0, Math.round(Number(seconds)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

/** 0 -> "00:00", 303 -> "05:03", 3723 -> "1:02:03" */
export const formatTime = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** "2CS/ISI": a class is named by its year and, when it has one, its specialty. */
export const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);
