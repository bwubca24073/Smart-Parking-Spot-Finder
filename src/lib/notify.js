import Swal from "sweetalert2";

const base = Swal.mixin({ background: "#0f1a2b", color: "#e5edf8", confirmButtonColor: "#2563eb", cancelButtonColor: "#334155" });
const toastBase = Swal.mixin({
  toast: true, position: "top-end", showConfirmButton: false, timer: 3200, timerProgressBar: true,
  background: "#0f1a2b", color: "#e5edf8",
});

export const toast = {
  success: (title) => toastBase.fire({ icon: "success", title }),
  error: (title) => toastBase.fire({ icon: "error", title, timer: 4800 }),
  info: (title) => toastBase.fire({ icon: "info", title }),
};

export async function confirm({ title, text, confirmText = "Yes", danger = false }) {
  const r = await base.fire({
    title, text, icon: danger ? "warning" : "question", showCancelButton: true,
    confirmButtonText: confirmText, confirmButtonColor: danger ? "#dc2626" : "#2563eb", reverseButtons: true,
  });
  return r.isConfirmed;
}
