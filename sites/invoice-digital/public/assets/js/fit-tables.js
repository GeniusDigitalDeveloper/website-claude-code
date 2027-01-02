// Jadual senarai muat dalam setiap peranti (telefon, tablet, iPad, laptop, TV):
// jika jadual lebih lebar daripada kotaknya (cth. tablet + menu sisi, atau kandungan pakej panjang),
// ia bertukar automatik ke paparan kad (kelas .stack). Tiada butang/lajur terkeluar, tiada skrol mendatar.
let queued = false;
function fit() {
  queued = false;
  document.querySelectorAll("table.tbl").forEach((t) => {
    const box = t.parentElement; if (!box || !box.clientWidth) return;
    t.classList.remove("stack");
    const over = Math.max(t.scrollWidth, t.getBoundingClientRect().width) > box.clientWidth + 1;
    if (over) t.classList.add("stack");
  });
}
const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(fit); } };
if (typeof window !== "undefined") {
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("resize", schedule); window.addEventListener("orientationchange", schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();
}
