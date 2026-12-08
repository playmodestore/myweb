(function () {
  "use strict";
  function initAdSlot() {
    var slot = document.getElementById("montage-ad");
    if (!slot) return;
    // Agar future mein banner lagana ho toh yaha script daalna
    slot.innerHTML = '<span>Advertisement</span>';
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdSlot);
  } else {
    initAdSlot();
  }
})();