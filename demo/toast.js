let t;
export function toast(msg) {
  let el = document.getElementById("demo-toast");
  if (!el) { el = document.createElement("div"); el.id = "demo-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg; el.style.opacity = "1";
  clearTimeout(t); t = setTimeout(() => { el.style.opacity = "0"; }, 3200);
}
