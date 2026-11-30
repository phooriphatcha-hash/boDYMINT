/* ==========================================================================
   Body Scent — script.js (ใช้ร่วมกันทุกหน้า)
   - ทุกหน้า : เมนูมือถือ (.nav-toggle)
   - product.html : #filter-bar, #product-list
   - order.html   : #orderForm, #customerName, #contact, #items, #total, #note
   - admin.html   : #ordersTable tbody
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     ตั้งค่า
     ------------------------------------------------------------------------ */
  var PRODUCTS_URL = "products.json";

  var ORDER_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbxn5sEqxd49Z_gLRjYu3XuyUbCmUPHjupXCWq_Mq-xol9pX7tTiQ7mTo7n-y-K5m58VEQ/exec";

  var ORDERS_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQqwjT5gysI4sG-zjRAY1JHfF4QEzSZOIXYhk96mwnY0F3Zmm8HVpzeS0i3fAzJicdSL0TZyOURuGBk/pub?gid=0&single=true&output=csv";

  var MOODS = [
    { key: "all", label: "ทั้งหมด" },
    { key: "fresh", label: "Fresh" },
    { key: "sweet", label: "Sweet" },
    { key: "confident", label: "Confident" },
    { key: "romance", label: "Romance" }
  ];

  var TYPE_LABELS = { spray: "สเปรย์", rollon: "โรลออน" };

  /* ------------------------------------------------------------------------
     ตัวช่วยทั่วไป
     ------------------------------------------------------------------------ */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(n) {
    var num = Number(n);
    return isNaN(num) ? String(n) : num.toLocaleString("th-TH");
  }

  function moodLabel(key) {
    for (var i = 0; i < MOODS.length; i++) {
      if (MOODS[i].key === key) return MOODS[i].label;
    }
    return key;
  }

  /* ------------------------------------------------------------------------
     ทุกหน้า: เมนูมือถือ
     ------------------------------------------------------------------------ */
  function initNav() {
    var toggle = $(".nav-toggle");
    var nav = $(".nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ========================================================================
     1) product.html — แสดงสินค้า + กรองตาม mood
     ======================================================================== */
  function initProducts() {
    var list = $("#product-list");
    var filterBar = $("#filter-bar");
    if (!list) return;

    list.innerHTML = '<p class="muted">กำลังโหลดสินค้า...</p>';

    fetch(PRODUCTS_URL)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (products) {
        renderProducts(list, products);
        setupFilter(filterBar, list);
      })
      .catch(function (error) {
        console.error(error);
        list.innerHTML =
          '<p class="muted">โหลดรายการสินค้าไม่สำเร็จ กรุณารีเฟรชหน้าอีกครั้ง</p>';
      });
  }

  function buildOrderUrl(product) {
    var itemName = product.name + (product.size ? " " + product.size : "");
    var params = new URLSearchParams();
    params.set("item", itemName);
    params.set("price", product.price);
    return "order.html?" + params.toString();
  }

  function renderProducts(list, products) {
    list.innerHTML = products
      .map(function (p) {
        var meta = p.size ? p.size : TYPE_LABELS[p.type] || "";
        return (
          '<article class="product-card" data-mood="' + escapeHtml(p.mood) + '">' +
            '<div class="product-card__media">' +
              '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy">' +
            "</div>" +
            '<div class="product-card__body">' +
              '<div class="product-card__mood">' +
                '<span class="mood-dot"></span>' +
                "<span>" + escapeHtml(moodLabel(p.mood)) + "</span>" +
              "</div>" +
              '<h3 class="product-card__name">' + escapeHtml(p.name) + "</h3>" +
              '<p class="product-card__meta">' + escapeHtml(meta) + "</p>" +
              '<div class="product-card__footer">' +
                '<span class="price">' + escapeHtml(formatPrice(p.price)) + "<small>บาท</small></span>" +
                '<a class="btn btn--small" href="' + escapeHtml(buildOrderUrl(p)) + '">สั่งซื้อ</a>' +
              "</div>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function setupFilter(filterBar, list) {
    var cards = list.querySelectorAll(".product-card");

    // สร้างปุ่มกรองให้เองถ้าใน HTML ยังไม่มีปุ่ม
    if (filterBar && !filterBar.querySelector(".filter-btn")) {
      filterBar.innerHTML = MOODS.map(function (m) {
        return (
          '<button type="button" class="filter-btn" data-mood="' + m.key + '">' +
          escapeHtml(m.label) + "</button>"
        );
      }).join("");
    }

    var buttons = filterBar ? filterBar.querySelectorAll(".filter-btn") : [];

    function applyFilter(mood, updateUrl) {
      var valid = MOODS.some(function (m) { return m.key === mood; });
      if (!valid) mood = "all";

      cards.forEach(function (card) {
        card.hidden = !(mood === "all" || card.getAttribute("data-mood") === mood);
      });

      buttons.forEach(function (btn) {
        var active = btn.getAttribute("data-mood") === mood;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (updateUrl && window.history && history.replaceState) {
        var url = new URL(window.location.href);
        if (mood === "all") url.searchParams.delete("mood");
        else url.searchParams.set("mood", mood);
        history.replaceState(null, "", url.toString());
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-mood"), true);
      });
    });

    // กรองอัตโนมัติจาก ?mood=xxx
    var initial = (new URLSearchParams(window.location.search).get("mood") || "all").toLowerCase();
    applyFilter(initial, false);
  }

  /* ========================================================================
     2) order.html — เติมฟอร์มอัตโนมัติ + ส่งออเดอร์
     ======================================================================== */
  function initOrder() {
    var form = $("#orderForm");
    if (!form) return;

    // อ่าน item และ price จาก URL แล้วเติมทั้งสองช่อง
    var params = new URLSearchParams(window.location.search);
    var item = params.get("item");
    var price = params.get("price");

    var itemsInput = $("#items");
    var totalInput = $("#total");

    if (itemsInput && item) itemsInput.value = item;
    if (totalInput && price) totalInput.value = price;

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (form.reportValidity && !form.reportValidity()) return;

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) {
        if (submitBtn.disabled) return;
        submitBtn.disabled = true;
      }

      var payload = {
        customerName: $("#customerName").value,
        contact: $("#contact").value,
        items: $("#items").value,
        total: $("#total").value,
        note: $("#note") ? $("#note").value : ""
      };

      fetch(ORDER_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(payload)
      })
        .then(() => { window.location.href = "thankyou.html"; })
        .catch(error => {
          console.error(error);
          if (submitBtn) submitBtn.disabled = false;
          alert("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
        });
    });
  }

  /* ========================================================================
     3) admin.html — ตารางออเดอร์จาก Google Sheets (CSV)
     ======================================================================== */

  // parse CSV เอง: รองรับเครื่องหมายคำพูด, "" ที่อยู่ในช่อง, และขึ้นบรรทัดใหม่ในช่อง
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;

    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // ตัด BOM

    for (var i = 0; i < text.length; i++) {
      var ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }

    // แถวสุดท้ายที่ไม่มีขึ้นบรรทัดใหม่ปิดท้าย
    if (field !== "" || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows;
  }

  function initAdmin() {
    var tbody = $("#ordersTable tbody");
    if (!tbody) return;

    var COLS = 6;

    function showMessage(text) {
      tbody.innerHTML = "";
      var tr = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = COLS;
      td.textContent = text;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    showMessage("กำลังโหลดข้อมูล...");

    // เติม parameter กันแคชของเบราว์เซอร์
    var url = ORDERS_CSV_URL + "&_=" + Date.now();

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (text) {
        var rows = parseCSV(text);

        // ตัดแถวหัวตาราง และแถวว่าง
        var data = rows.slice(1).filter(function (r) {
          return r.some(function (cell) { return cell.trim() !== ""; });
        });

        if (data.length === 0) {
          showMessage("ยังไม่มีออเดอร์");
          return;
        }

        // ชีตเพิ่มรายการใหม่ต่อท้ายเสมอ จึงกลับลำดับเพื่อให้ล่าสุดขึ้นก่อน
        data.reverse();

        tbody.innerHTML = "";
        data.forEach(function (r) {
          var tr = document.createElement("tr");
          for (var c = 0; c < COLS; c++) {
            var td = document.createElement("td");
            td.textContent = r[c] != null ? r[c] : "";
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
      })
      .catch(function (error) {
        console.error(error);
        showMessage("โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้าอีกครั้ง");
      });
  }

  /* ------------------------------------------------------------------------
     เริ่มทำงาน — แต่ละฟังก์ชันจะทำงานเฉพาะหน้าที่มี element ของตัวเอง
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initProducts();
    initOrder();
    initAdmin();
  });
})();
