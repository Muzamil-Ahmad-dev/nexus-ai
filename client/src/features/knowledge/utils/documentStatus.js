const STATUS_CONFIG = {
  uploaded: {
    label: "Uploaded",
    className: "bg-blue-500/10 text-blue-400",
  },

  processing: {
    label: "Processing",
    className: "bg-amber-500/10 text-amber-400",
  },

  ready: {
    label: "Ready",
    className: "bg-emerald-500/10 text-emerald-400",
  },

  failed: {
    label: "Failed",
    className: "bg-red-500/10 text-red-400",
  },
};

export const getDocumentStatus = (status) => {
  return Object.hasOwn(STATUS_CONFIG, status)
    ? STATUS_CONFIG[status]
    : {
        label: "Unknown",
        className: "bg-slate-700 text-slate-400",
      };
};
