const list = document.getElementById("actionList");
if (list) {
  for (let i = 1; i <= 4; i++) {
    const saved = localStorage.getItem("click_" + i) || "Not Assigned";
    const li = document.createElement("li");
    li.textContent = `${i} Click → ${saved}`;
    list.appendChild(li);
  }
}
