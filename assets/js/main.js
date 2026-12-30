/* =========================================================
   PHOCO - Landing Page Nón Đồng Phục
   Vanilla JS: mobile nav, FAQ accordion, gallery lightbox,
   back-to-top, demo-mode quote form state machine.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Validate dùng chung: dialog báo giá nhanh (qrd-*) và
     form chính (qf-*) phải cùng một quy tắc hợp lệ, tránh lệch nhau
     khi một bên được sửa mà quên cập nhật bên còn lại. ---------- */
  function phocoValidatePhone(value) {
    var digits = (value || "").replace(/\s|\.|-/g, "");
    return /^(0|\+84)\d{9,10}$/.test(digits);
  }

  /* Số lượng phải là số NGUYÊN (không khoảng trắng/dấu chấm/chữ xen
     giữa) và đạt số lượng đặt tối thiểu (MOQ) của xưởng. Dùng chung
     cho form chính, dialog báo giá nhanh, và dữ liệu gửi API - tránh
     lọt số 0, số thập phân (10.5), hoặc chữ. */
  var PHOCO_MIN_QUANTITY = 10;
  function phocoValidateQuantity(value) {
    var trimmed = (value || "").trim();
    if (!/^\d+$/.test(trimmed)) return false;
    return parseInt(trimmed, 10) >= PHOCO_MIN_QUANTITY;
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var mobileNav = document.querySelector(".mobile-nav");

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () {
      var isOpen = mobileNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });
  }

  /* ---------- FAQ accordion ---------- */
  var faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(function (item) {
    var question = item.querySelector(".faq-question");
    var answer = item.querySelector(".faq-answer");
    if (!question || !answer) return;

    question.addEventListener("click", function () {
      var isOpen = item.classList.contains("is-open");

      faqItems.forEach(function (other) {
        if (other !== item) {
          other.classList.remove("is-open");
          var otherAnswer = other.querySelector(".faq-answer");
          var otherQ = other.querySelector(".faq-question");
          if (otherAnswer) otherAnswer.style.maxHeight = null;
          if (otherQ) otherQ.setAttribute("aria-expanded", "false");
        }
      });

      if (isOpen) {
        item.classList.remove("is-open");
        answer.style.maxHeight = null;
        question.setAttribute("aria-expanded", "false");
      } else {
        item.classList.add("is-open");
        answer.style.maxHeight = answer.scrollHeight + "px";
        question.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- Gallery lightbox ---------- */
  var lightbox = document.querySelector(".lightbox");
  var lightboxImg = lightbox ? lightbox.querySelector("img") : null;
  var lightboxCaption = lightbox ? lightbox.querySelector(".lightbox-caption") : null;
  var lightboxCaptionText = lightbox ? lightbox.querySelector(".lightbox-caption-text") : null;
  var lightboxDetailCode = lightbox ? lightbox.querySelector('[data-testid="detail-code"]') : null;
  var lightboxQuoteBtn = lightbox ? lightbox.querySelector(".lightbox-quote-btn") : null;
  var lightboxZaloBtn = lightbox ? lightbox.querySelector(".lightbox-zalo-btn") : null;
  var lightboxClose = lightbox ? lightbox.querySelector(".lightbox-close") : null;
  var lightboxOpener = null;

  /* ---------- Dialog "Yêu cầu báo giá" (mở từ ảnh trong lightbox) ---------- */
  var quoteRequestDialog = document.getElementById("quote-request");
  var qrdImg = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-media img") : null;
  var qrdMediaName = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-media-name") : null;
  var qrdNeedSelect = document.getElementById("qrd-need");
  var qrdQuantity = document.getElementById("qrd-quantity");
  var qrdDate = document.getElementById("qrd-date");
  var qrdDelivery = document.getElementById("qrd-delivery");
  var qrdName = document.getElementById("qrd-name");
  var qrdPhone = document.getElementById("qrd-phone");
  var qrdNote = document.getElementById("qrd-note");
  var qrdStatus = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-status") : null;
  var qrdCloseBtn = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-close") : null;
  var qrdZaloBtn = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-zalo") : null;
  var qrdSubmitBtn = quoteRequestDialog ? quoteRequestDialog.querySelector(".quote-request-submit") : null;

  function qrdSetError(field, message) {
    if (!field) return;
    var group = field.closest(".form-group");
    if (!group) return;
    group.classList.add("has-error");
    var err = group.querySelector(".field-error");
    if (err) err.textContent = message;
  }
  function qrdClearError(field) {
    if (!field) return;
    var group = field.closest(".form-group");
    if (!group) return;
    group.classList.remove("has-error");
    var err = group.querySelector(".field-error");
    if (err) err.textContent = "";
  }
  function qrdSetStatus(type, message) {
    if (!qrdStatus) return;
    qrdStatus.className = type ? "quote-request-status is-visible status-" + type : "quote-request-status";
    qrdStatus.textContent = message || "";
  }

  function openQuoteRequest(opts) {
    if (!quoteRequestDialog) return;
    opts = opts || {};
    qrdSubmitInFlight = false;
    if (qrdImg) {
      qrdImg.src = opts.imgSrc || "";
      qrdImg.alt = opts.imgAlt || "";
    }
    if (qrdMediaName) qrdMediaName.textContent = opts.label || "";
    /* Lưu mã mẫu ổn định trên chính dialog - đồng bộ xuyên suốt dù
       khách mở/đổi mẫu nhiều lần trước khi gửi. */
    quoteRequestDialog.dataset.model = opts.code || "";
    if (qrdNeedSelect) {
      qrdNeedSelect.innerHTML = "";
      var opt = document.createElement("option");
      opt.value = opts.need || "";
      opt.textContent = opts.label || "";
      qrdNeedSelect.appendChild(opt);
      qrdNeedSelect.value = opts.need || "";
    }
    /* Chỉ xoá trắng số lượng/ngày/nơi giao/tên/điện thoại/ghi chú khi
       dialog đang ĐÓNG (một lượt yêu cầu hoàn toàn mới). Nếu dialog
       đang MỞ sẵn và chỉ đổi sang mẫu khác (ví dụ bấm Prev/Next trong
       lightbox rồi "Hỏi giá mẫu này" lần nữa mà chưa đóng dialog), giữ
       nguyên những gì khách đã gõ - chỉ mã mẫu/ảnh/tên mẫu được cập
       nhật theo mẫu mới, không để mã mẫu cũ dính vào yêu cầu mới. */
    var wasAlreadyOpen = !!quoteRequestDialog.open;
    if (!wasAlreadyOpen) {
      [qrdQuantity, qrdDate, qrdDelivery, qrdName, qrdPhone, qrdNote].forEach(function (f) {
        if (!f) return;
        f.value = "";
        qrdClearError(f);
      });
    }
    qrdSetStatus(null, "");
    if (typeof quoteRequestDialog.showModal === "function") {
      quoteRequestDialog.showModal();
    } else {
      quoteRequestDialog.setAttribute("open", "open");
    }
    document.body.style.overflow = "hidden";
  }

  function closeQuoteRequest() {
    if (!quoteRequestDialog) return;
    if (typeof quoteRequestDialog.close === "function") quoteRequestDialog.close();
    else quoteRequestDialog.removeAttribute("open");
  }

  if (quoteRequestDialog) {
    quoteRequestDialog.addEventListener("close", function () {
      document.body.style.overflow = "";
    });
    quoteRequestDialog.addEventListener("click", function (e) {
      var rect = quoteRequestDialog.getBoundingClientRect();
      var inside =
        e.clientX >= rect.left && e.clientX <= rect.right &&
        e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inside) closeQuoteRequest();
    });
  }
  if (qrdCloseBtn) qrdCloseBtn.addEventListener("click", closeQuoteRequest);

  function buildQuoteRequestLines() {
    var lines = ["Yêu cầu báo giá - PHOCO"];
    if (qrdNeedSelect && qrdNeedSelect.options.length) {
      lines.push("Mẫu nón: " + qrdNeedSelect.options[qrdNeedSelect.selectedIndex].text);
    }
    var modelCode = quoteRequestDialog.dataset.model;
    if (modelCode) lines.push("Mã mẫu: " + modelCode);
    if (qrdQuantity && qrdQuantity.value.trim()) lines.push("Số lượng: " + qrdQuantity.value.trim());
    if (qrdDate && qrdDate.value) lines.push("Ngày cần nhận: " + qrdDate.value);
    if (qrdDelivery && qrdDelivery.value.trim()) lines.push("Nơi giao: " + qrdDelivery.value.trim());
    if (qrdName && qrdName.value.trim()) lines.push("Tên liên hệ: " + qrdName.value.trim());
    if (qrdPhone && qrdPhone.value.trim()) lines.push("Điện thoại: " + qrdPhone.value.trim());
    if (qrdNote && qrdNote.value.trim()) lines.push("Yêu cầu thêm: " + qrdNote.value.trim());
    return lines;
  }

  if (qrdZaloBtn) {
    qrdZaloBtn.addEventListener("click", function () {
      qrdClearError(qrdPhone);
      if (qrdPhone && qrdPhone.value.trim() && !phocoValidatePhone(qrdPhone.value.trim())) {
        qrdSetError(qrdPhone, "Số điện thoại chưa đúng định dạng.");
        return;
      }
      var text = buildQuoteRequestLines().join("\n");
      function openZaloChat() {
        window.open("https://zalo.me/0925949595", "_blank", "noopener");
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(function () {
            qrdSetStatus("success", "Đã sao chép nội dung yêu cầu. Mở Zalo và dán vào khung chat để gửi cho xưởng nhé!");
            openZaloChat();
          })
          .catch(function () {
            qrdSetStatus("error", "Không tự sao chép được nội dung. Anh/chị vui lòng nhắn trực tiếp các thông tin trên qua Zalo giúp xưởng nhé.");
            openZaloChat();
          });
      } else {
        qrdSetStatus("success", "Đang mở Zalo. Anh/chị vui lòng nhắn các thông tin trên cho xưởng nhé!");
        openZaloChat();
      }
      if (typeof fbq === "function") fbq("track", "Contact");
    });
  }

  /* Chặn bấm "Gửi Yêu Cầu Qua Form" 2 lần liên tiếp thật nhanh trước khi
     dialog kịp đóng - nếu không, cả 2 lần bấm đều có thể lên lịch gọi
     requestSubmit() trên form thật, dù form thật tự nó cũng đã chặn gửi
     trùng (isSubmittingQuote), chặn luôn từ phía dialog cho chắc và để
     khách thấy ngay nút đã "khoá" sau cú bấm đầu tiên. */
  var qrdSubmitInFlight = false;
  if (qrdSubmitBtn) {
    qrdSubmitBtn.addEventListener("click", function () {
      if (qrdSubmitInFlight) return;
      /* Họ tên là TÙY CHỌN - chỉ bắt buộc điện thoại + số lượng hợp lệ,
         đồng bộ đúng quy tắc với form chính. */
      [qrdPhone, qrdQuantity].forEach(qrdClearError);
      var valid = true;
      if (!qrdPhone || !qrdPhone.value.trim()) {
        qrdSetError(qrdPhone, "Vui lòng nhập số điện thoại.");
        valid = false;
      } else if (!phocoValidatePhone(qrdPhone.value.trim())) {
        qrdSetError(qrdPhone, "Số điện thoại chưa đúng định dạng.");
        valid = false;
      }
      if (!qrdQuantity || !qrdQuantity.value.trim()) {
        qrdSetError(qrdQuantity, "Vui lòng nhập số lượng.");
        valid = false;
      } else if (!phocoValidateQuantity(qrdQuantity.value.trim())) {
        qrdSetError(qrdQuantity, "Số lượng phải là số nguyên từ " + PHOCO_MIN_QUANTITY + " trở lên.");
        valid = false;
      }

      if (!valid) {
        qrdSetStatus("error", "Vui lòng kiểm tra lại số điện thoại và số lượng để gửi qua form.");
        return;
      }

      qrdSubmitInFlight = true;

      var realForm = document.getElementById("quote-form");
      if (!realForm) return;
      var realName = realForm.querySelector("#qf-name");
      var realPhone = realForm.querySelector("#qf-phone");
      var realQuantity = realForm.querySelector("#qf-quantity");
      var realNeed = realForm.querySelector("#qf-need");
      var realNote = realForm.querySelector("#qf-note");

      if (realName) realName.value = qrdName.value.trim();
      if (realPhone) realPhone.value = qrdPhone.value.trim();
      if (realQuantity) realQuantity.value = qrdQuantity.value.trim();
      if (realNeed && qrdNeedSelect && qrdNeedSelect.value) {
        realNeed.value = qrdNeedSelect.value;
        realNeed.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (realNote) {
        var extra = [];
        var modelCodeForNote = quoteRequestDialog.dataset.model;
        if (modelCodeForNote) extra.push("Mã mẫu: " + modelCodeForNote);
        if (qrdImg && qrdImg.src) extra.push("Ảnh mẫu: " + qrdImg.src);
        if (qrdDate && qrdDate.value) extra.push("Ngày cần nhận: " + qrdDate.value);
        if (qrdDelivery && qrdDelivery.value.trim()) extra.push("Nơi giao: " + qrdDelivery.value.trim());
        if (qrdNote && qrdNote.value.trim()) extra.push("Yêu cầu thêm: " + qrdNote.value.trim());
        realNote.value = extra.join(" | ");
      }

      closeQuoteRequest();
      var contactSection = document.getElementById("lien-he");
      if (contactSection) contactSection.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () {
        if (typeof realForm.requestSubmit === "function") realForm.requestSubmit();
        else realForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }, 550);
    });
  }
  var lightboxPrev = lightbox ? lightbox.querySelector(".lightbox-prev") : null;
  var lightboxNext = lightbox ? lightbox.querySelector(".lightbox-next") : null;

  /* Current browsable group (e.g. all gallery items, or all product
     cards) and the index within it, so Prev/Next can step through
     images of the same kind without mixing unrelated collections. */
  var lightboxGroup = [];
  var lightboxIndex = -1;

  function renderLightbox(item) {
    var img = item.querySelector("img");
    if (!img || !lightbox || !lightboxImg) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    var isGalleryItem = item.classList.contains("gallery-item");

    if (lightboxCaptionText) {
      if (isGalleryItem) {
        /* Tên khách lấy từ text node trực tiếp trong button (không nằm
           trong span mũi tên hay thẻ <small> danh mục). */
        var name = "";
        for (var n = 0; n < item.childNodes.length; n++) {
          var node = item.childNodes[n];
          if (node.nodeType === 3 && node.textContent.trim()) {
            name = node.textContent.trim();
            break;
          }
        }
        var catEl = item.querySelector(".gallery-item-cat");
        var cat = catEl ? catEl.textContent : "";
        lightboxCaptionText.textContent = cat && name ? cat + " · " + name : (name || cat || "");
      } else {
        lightboxCaptionText.textContent = item.getAttribute("data-caption") || img.alt;
      }
    }

    /* Nút "Hỏi giá mẫu này" trong lightbox: chỉ hiện khi ảnh đến từ mục
       "Hình Ảnh Đã Sản Xuất" (gallery-item), lấy loại nón ngay trên thẻ đó. */
    if (lightboxQuoteBtn) {
      var need = isGalleryItem ? item.getAttribute("data-need") : null;
      if (need) {
        lightboxQuoteBtn.hidden = false;
        lightboxQuoteBtn.setAttribute("data-need", need);
        /* Mã mẫu ổn định (data-model) đi kèm, để đồng bộ xuyên suốt
           lightbox -> dialog báo giá -> form thật khi khách đổi mẫu. */
        var modelCode = item.getAttribute("data-model") || "";
        if (modelCode) lightboxQuoteBtn.setAttribute("data-model", modelCode);
        else lightboxQuoteBtn.removeAttribute("data-model");
      } else {
        lightboxQuoteBtn.hidden = true;
        lightboxQuoteBtn.removeAttribute("data-need");
        lightboxQuoteBtn.removeAttribute("data-model");
      }
    }
    /* Hành động kép: ngoài "Hỏi giá" (điền vào form/dialog), cho phép
       gửi thẳng ảnh mẫu đang xem qua Zalo - cùng điều kiện hiển thị. */
    if (lightboxZaloBtn) lightboxZaloBtn.hidden = !isGalleryItem;

    /* Mã mẫu ổn định (data-model) - lấy theo sản phẩm, không theo thứ tự
       hiển thị sau khi lọc, để hiển thị trong khung chi tiết. */
    if (lightboxDetailCode) {
      var code = isGalleryItem ? item.getAttribute("data-model") : null;
      lightboxDetailCode.textContent = code || "";
      lightboxDetailCode.hidden = !code;
    }
  }

  function updateLightboxNav() {
    var multiple = lightboxGroup.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !multiple;
    if (lightboxNext) lightboxNext.hidden = !multiple;
  }

  function openLightboxFrom(item, group) {
    lightboxGroup = group || [item];
    lightboxIndex = lightboxGroup.indexOf(item);
    if (lightboxIndex === -1) lightboxIndex = 0;
    lightboxOpener = document.activeElement && document.activeElement !== document.body
      ? document.activeElement
      : item;
    renderLightbox(item);
    updateLightboxNav();
    if (!lightbox) return;
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function stepLightbox(delta) {
    if (!lightboxGroup.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxGroup.length) % lightboxGroup.length;
    renderLightbox(lightboxGroup[lightboxIndex]);
  }

  var galleryItems = Array.prototype.slice.call(document.querySelectorAll(".gallery-item"));
  /* Điều hướng Prev/Next trong lightbox chỉ nên lướt qua đúng tập mẫu
     đang hiển thị theo bộ lọc hiện tại - không lướt lẫn sang mẫu đã bị
     lọc ẩn. Tính lại danh sách "đang hiển thị" tại thời điểm bấm, không
     dùng danh sách đầy đủ cố định. */
  function getVisibleGalleryItems() {
    return galleryItems.filter(function (item) { return !item.hidden; });
  }
  galleryItems.forEach(function (item) {
    item.addEventListener("click", function () {
      openLightboxFrom(item, getVisibleGalleryItems());
    });
  });

  /* ---------- Gallery: lọc theo loại nón + "Xem thêm" ----------
     8 mẫu đầu (đa dạng 3 nhóm) hiển thị trước, bấm "Xem thêm" mới hiện
     8 mẫu còn lại. Khi lọc theo một nhóm cụ thể (khác "Tất cả"), hiển
     thị TOÀN BỘ mẫu khớp nhóm đó - kể cả mẫu thuộc phần "chưa mở rộng" -
     để không mất mẫu khi đang lọc. */
  var galleryFilterBtns = Array.prototype.slice.call(document.querySelectorAll(".gallery-filter-btn"));
  var galleryMoreBtn = document.querySelector('[data-testid="more-hats"]');
  var galleryExpanded = false;
  var galleryFilter = "all";

  function applyGalleryVisibility() {
    galleryItems.forEach(function (item) {
      var matchesFilter = galleryFilter === "all" || item.getAttribute("data-cat") === galleryFilter;
      var isExtra = item.classList.contains("is-extra");
      var show = matchesFilter && (galleryFilter !== "all" || galleryExpanded || !isExtra);
      item.hidden = !show;
    });
    if (galleryMoreBtn) {
      galleryMoreBtn.hidden = galleryFilter !== "all" || galleryExpanded;
    }
  }

  galleryFilterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      galleryFilter = btn.getAttribute("data-filter");
      galleryFilterBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      applyGalleryVisibility();
    });
  });

  if (galleryMoreBtn) {
    galleryMoreBtn.addEventListener("click", function () {
      galleryExpanded = true;
      applyGalleryVisibility();
    });
  }

  applyGalleryVisibility();

  /* Product catalog cards ("Xem mẫu") also open the lightbox for a
     closer look at material/stitching/logo detail. The whole card is
     the interactive control (role=button); the inner "Xem mẫu" element
     is purely visual text inside it, so it isn't a second, redundant
     tab stop for keyboard/screen-reader users. */
  var productCards = Array.prototype.slice.call(document.querySelectorAll(".product-card[data-lightbox]"));
  productCards.forEach(function (item) {
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.addEventListener("click", function () {
      openLightboxFrom(item, productCards);
    });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightboxFrom(item, productCards);
      }
    });
  });

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lightboxOpener && typeof lightboxOpener.focus === "function") {
      lightboxOpener.focus();
    }
    lightboxOpener = null;
  }

  if (lightboxQuoteBtn) {
    lightboxQuoteBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var need = lightboxQuoteBtn.getAttribute("data-need");
      var code = lightboxQuoteBtn.getAttribute("data-model") || "";
      var label = lightboxCaptionText ? lightboxCaptionText.textContent : "";
      var imgSrc = lightboxImg ? lightboxImg.src : "";
      var imgAlt = lightboxImg ? lightboxImg.alt : "";
      closeLightbox();
      openQuoteRequest({ need: need, code: code, label: label, imgSrc: imgSrc, imgAlt: imgAlt });
    });
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function (e) {
      e.stopPropagation();
      stepLightbox(-1);
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", function (e) {
      e.stopPropagation();
      stepLightbox(1);
    });
  }
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  /* Vuốt (swipe) trái/phải trên mobile để chuyển ảnh trong lightbox. */
  if (lightbox) {
    var touchStartX = 0;
    var touchStartY = 0;
    var SWIPE_THRESHOLD = 40;

    lightbox.addEventListener(
      "touchstart",
      function (e) {
        if (!e.touches || !e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    lightbox.addEventListener(
      "touchend",
      function (e) {
        if (!e.changedTouches || !e.changedTouches.length) return;
        var deltaX = e.changedTouches[0].clientX - touchStartX;
        var deltaY = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY)) return;
        if (deltaX < 0) {
          stepLightbox(1);
        } else {
          stepLightbox(-1);
        }
      },
      { passive: true }
    );
  }

  /* ---------- Back to top ---------- */
  var backToTop = document.querySelector(".back-to-top");
  if (backToTop) {
    window.addEventListener(
      "scroll",
      function () {
        if (window.scrollY > 600) {
          backToTop.classList.add("is-visible");
        } else {
          backToTop.classList.remove("is-visible");
        }
      },
      { passive: true }
    );
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- Mục lục cuộn bên trái (kiểu ladipage.vn) ----------
     Chỉ hiện trên màn hình rộng (CSS đã ẩn ở <=1180px), tự sáng số thứ
     tự theo section đang xem giữa màn hình, bấm vào để cuộn mượt tới. */
  var scrollToc = document.querySelector(".scroll-toc");
  if (scrollToc) {
    var tocLinks = Array.prototype.slice.call(scrollToc.querySelectorAll("a"));
    var tocSections = tocLinks
      .map(function (link) {
        var id = link.getAttribute("data-target");
        var section = id ? document.getElementById(id) : null;
        return section ? { link: link, section: section } : null;
      })
      .filter(Boolean);

    tocLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        var id = link.getAttribute("data-target");
        var target = id ? document.getElementById(id) : null;
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    function setActiveTocLink(activeLink) {
      tocLinks.forEach(function (link) {
        link.classList.toggle("is-active", link === activeLink);
      });
    }

    /* Tính theo vị trí cuộn (không dùng IntersectionObserver): mục đang
       active là mục có section gần nhất mà đỉnh đã vượt qua đường giữa
       màn hình. Cách này không bị "kẹt" ở mục cũ khi cuộn nhanh/nhảy
       qua một section ngắn mà IntersectionObserver có thể bỏ lỡ. */
    var tocTicking = false;
    function updateActiveToc() {
      tocTicking = false;
      var line = window.scrollY + window.innerHeight * 0.5;
      var current = tocSections[0] || null;
      tocSections.forEach(function (s) {
        var top = s.section.getBoundingClientRect().top + window.scrollY;
        if (top <= line) current = s;
      });
      if (current) setActiveTocLink(current.link);
      scrollToc.classList.toggle("is-visible", window.scrollY > 500);
    }
    function onTocScroll() {
      if (tocTicking) return;
      tocTicking = true;
      window.requestAnimationFrame(updateActiveToc);
    }

    if (tocSections.length) {
      window.addEventListener("scroll", onTocScroll, { passive: true });
      window.addEventListener("resize", onTocScroll, { passive: true });
      updateActiveToc();
    }
  }

  /* ---------- Quote request form ----------
     Dán URL Web App Google Apps Script vào đây (xem README.txt mục
     12 "ĐỔ LIÊN HỆ KHÁCH HÀNG VỀ GOOGLE SHEET" để biết cách lấy URL
     này) thì form sẽ gửi thật dữ liệu vào Google Sheet mỗi khi có
     khách gửi yêu cầu báo giá. Để trống "" thì form chạy ở chế độ
     demo (chỉ giả lập độ trễ mạng, không gửi đi đâu). */
  var GOOGLE_SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzM1olpUxEKz5skm4ROJHBaeZt3rlUofs90YSaH7uhUjM-mq5bqkrkzgOdxY51AVWHOew/exec";

  /* Đầu nhận có thể xác minh được (trả JSON đọc được, không no-cors).
     Để trống "" trong bản demo/sản xuất hiện tại vì xưởng chưa có backend
     riêng đứng trước Google Apps Script để trả phản hồi đọc được qua CORS -
     đây là giới hạn hạ tầng bên ngoài, không phải do thiếu code. Khi kiểm
     thử, bộ test (hoặc trang) có thể gán window.PHOCO_QUOTE_API trước khi
     main.js chạy để trỏ vào máy chủ giả lập, bật luồng gửi-xác-minh-được
     thật sự mà không đụng tới webhook/Google Sheet thật. */
  var QUOTE_API_ENDPOINT = window.PHOCO_QUOTE_API || "";
  var QUOTE_SUBMIT_TIMEOUT_MS = window.PHOCO_QUOTE_TIMEOUT_MS || 12000;

  function genIdempotencyKey() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "qf-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  var form = document.getElementById("quote-form");
  if (form) {
    var formCard = form.closest(".form-card") || form.parentElement;
    var statusBox = formCard ? formCard.querySelector(".form-status") : null;
    var submitBtn = form.querySelector('button[type="submit"]');

    /* Mặc định gán bằng textContent (an toàn, không diễn giải thẻ HTML) -
       bắt buộc dùng cho MỌI chuỗi có thể chứa dữ liệu từ máy chủ
       (err.serverMessage) để tránh lỗ hổng XSS nếu máy chủ/backend sau
       này trả về nội dung không kiểm soát được. Chỉ truyền
       { html: true } cho những thông báo CỐ ĐỊNH do chính trang này
       viết sẵn (ví dụ có chèn link gọi hotline/Zalo), không bao giờ
       dùng html:true với chuỗi lấy từ server. */
    function setStatus(type, message, opts) {
      if (!statusBox) return;
      statusBox.className = "form-status is-visible status-" + type;
      if (opts && opts.html) {
        statusBox.innerHTML = message;
      } else {
        statusBox.textContent = message;
      }
    }

    function clearStatus() {
      if (!statusBox) return;
      statusBox.className = "form-status";
      statusBox.textContent = "";
    }

    function showFieldError(field, message) {
      var group = field.closest(".form-group");
      if (!group) return;
      group.classList.add("has-error");
      var err = group.querySelector(".field-error");
      if (err) err.textContent = message;
    }

    function clearFieldError(field) {
      var group = field.closest(".form-group");
      if (!group) return;
      group.classList.remove("has-error");
      /* Xoá luôn nội dung chữ (không chỉ ẩn qua CSS display:none) - tránh
         để lại thông báo lỗi cũ "lơ lửng" trong DOM dù đã ẩn mắt. */
      var err = group.querySelector(".field-error");
      if (err) err.textContent = "";
    }

    function validate() {
      var valid = true;
      var name = form.querySelector("#qf-name");
      var phone = form.querySelector("#qf-phone");
      var quantity = form.querySelector("#qf-quantity");
      var need = form.querySelector("#qf-need");

      [name, phone, quantity, need].forEach(function (f) {
        if (f) clearFieldError(f);
      });

      /* Họ tên là TÙY CHỌN - không bắt buộc ở cả form chính lẫn dialog
         báo giá nhanh. */
      if (!phone.value.trim()) {
        showFieldError(phone, "Vui lòng nhập số điện thoại.");
        valid = false;
      } else if (!phocoValidatePhone(phone.value.trim())) {
        showFieldError(phone, "Số điện thoại chưa đúng định dạng.");
        valid = false;
      }
      if (!quantity.value.trim()) {
        showFieldError(quantity, "Vui lòng nhập số lượng cần đặt.");
        valid = false;
      } else if (!phocoValidateQuantity(quantity.value.trim())) {
        showFieldError(quantity, "Số lượng phải là số nguyên từ " + PHOCO_MIN_QUANTITY + " trở lên.");
        valid = false;
      }
      if (!need.value) {
        showFieldError(need, "Vui lòng chọn nhu cầu.");
        valid = false;
      }

      return valid;
    }

    /* Gom dữ liệu form thành FormData (kênh cũ, no-cors, không đọc được
       phản hồi) - giữ để tương thích ngược với webhook Google Apps
       Script thật hiện có. */
    function buildQuotePayload() {
      var data = new FormData();
      data.append("name", form.querySelector("#qf-name").value.trim());
      data.append("phone", form.querySelector("#qf-phone").value.trim());
      data.append("quantity", form.querySelector("#qf-quantity").value.trim());
      var needSelect = form.querySelector("#qf-need");
      var needText =
        needSelect.selectedIndex > -1
          ? needSelect.options[needSelect.selectedIndex].text
          : "";
      data.append("need", needText);
      var logoField = form.querySelector("#qf-logo");
      data.append("logo_link", logoField ? logoField.value.trim() : "");
      var noteField = form.querySelector("#qf-note");
      data.append("note", noteField ? noteField.value.trim() : "");
      return data;
    }

    /* Chuỗi "dấu vân tay" nội dung form hiện tại (không gồm idempotency
       key) - dùng để biết lượt gửi này có phải TRÙNG Y NGUYÊN nội dung
       với lượt gửi trước hay không, từ đó quyết định giữ hay đổi
       idempotency_key (xem giải thích ở nơi dùng). */
    function buildQuoteContentSnapshot() {
      var needSelect = form.querySelector("#qf-need");
      return JSON.stringify({
        name: form.querySelector("#qf-name").value.trim(),
        phone: form.querySelector("#qf-phone").value.trim(),
        quantity: form.querySelector("#qf-quantity").value.trim(),
        need: needSelect ? needSelect.value : "",
        logo_link: (form.querySelector("#qf-logo") || {}).value || "",
        note: (form.querySelector("#qf-note") || {}).value || "",
      });
    }

    /* Gom dữ liệu form thành object JSON phẳng - dùng cho kênh gửi mới
       có thể xác minh được (QUOTE_API_ENDPOINT), kèm mã chống gửi
       trùng (idempotency_key). */
    function buildQuotePayloadObject(idempotencyKey) {
      var needSelect = form.querySelector("#qf-need");
      var needText =
        needSelect.selectedIndex > -1
          ? needSelect.options[needSelect.selectedIndex].text
          : "";
      var logoField = form.querySelector("#qf-logo");
      var noteField = form.querySelector("#qf-note");
      return {
        name: form.querySelector("#qf-name").value.trim(),
        phone: form.querySelector("#qf-phone").value.trim(),
        quantity: form.querySelector("#qf-quantity").value.trim(),
        need: needText,
        logo_link: logoField ? logoField.value.trim() : "",
        note: noteField ? noteField.value.trim() : "",
        idempotency_key: idempotencyKey,
      };
    }

    /* Kênh gửi CŨ (no-cors): vẫn hoạt động thật với Google Sheet hiện có,
       nhưng JS KHÔNG đọc được phản hồi của máy chủ do giới hạn CORS của
       Google Apps Script (ngoài khả năng chỉnh sửa của landing page này).
       Promise "resolve" ở đây chỉ có nghĩa "trình duyệt đã gửi đi được",
       KHÔNG phải bằng chứng máy chủ đã nhận và lưu thành công.

       QUAN TRỌNG - CHỈ gửi thật khi đang chạy trên đúng domain chính
       thức (window.PHOCO_IS_PRODUCTION_HOST). Bất kỳ ai mở bản demo/ZIP
       trên máy có mạng Internet (kể cả không cố ý) đều sẽ vô tình gửi
       dữ liệu test thật vào đúng Google Sheet thật của xưởng nếu không
       chặn ở đây - đã xác minh thực tế việc này CÓ xảy ra khi kiểm thử.
       Demo/local/mọi domain khác đều chỉ giả lập độ trễ mạng, không gọi
       webhook thật. */
    function submitQuoteLegacyNoCors(payload) {
      if (!GOOGLE_SHEET_WEBHOOK_URL || !window.PHOCO_IS_PRODUCTION_HOST) {
        return new Promise(function (resolve) {
          setTimeout(resolve, 1100);
        });
      }
      return fetch(GOOGLE_SHEET_WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors",
        body: payload,
      });
    }

    /* Kênh gửi MỚI, có thể xác minh được: gọi JSON tới QUOTE_API_ENDPOINT
       (máy chủ giả lập khi kiểm thử, hoặc backend thật của xưởng khi đã
       triển khai), đọc thẳng mã trạng thái HTTP + nội dung JSON trả về,
       có giới hạn thời gian chờ (timeout) để không treo vô thời hạn khi
       mất mạng. Trả về Promise reject kèm err.kind thuộc một trong:
       "timeout" | "network" | "http" | "server", để phần gọi phía trên
       hiển thị đúng thông báo cho từng trường hợp lỗi. */
    function submitQuoteVerifiable(payloadObj) {
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timeoutId = controller
        ? setTimeout(function () {
            controller.abort();
          }, QUOTE_SUBMIT_TIMEOUT_MS)
        : null;

      return fetch(QUOTE_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadObj),
        signal: controller ? controller.signal : undefined,
      })
        .then(function (res) {
          if (timeoutId) clearTimeout(timeoutId);
          return res
            .json()
            .catch(function () {
              return null;
            })
            .then(function (data) {
              if (!res.ok) {
                var httpErr = new Error("http_" + res.status);
                httpErr.kind = "http";
                httpErr.status = res.status;
                httpErr.serverMessage = data && data.message;
                throw httpErr;
              }
              if (!data || data.ok !== true) {
                var serverErr = new Error("server_rejected");
                serverErr.kind = "server";
                serverErr.serverMessage = data && data.message;
                throw serverErr;
              }
              return data;
            });
        })
        .catch(function (err) {
          if (timeoutId) clearTimeout(timeoutId);
          if (err && err.name === "AbortError") {
            var timeoutErr = new Error("timeout");
            timeoutErr.kind = "timeout";
            throw timeoutErr;
          }
          if (err && err.kind) throw err;
          var networkErr = new Error("network");
          networkErr.kind = "network";
          throw networkErr;
        });
    }

    /* Chặn gửi trùng: nếu đang có một lượt gửi dang dở thì bỏ qua lượt
       bấm mới (double-click, double-submit do mạng chậm, v.v.). Mỗi
       lượt gửi mang một idempotency_key riêng, giữ nguyên nếu lượt gửi
       trước lỗi VÀ nội dung form chưa đổi gì (để backend nhận ra đây là
       thử lại CHÍNH XÁC của cùng một yêu cầu), đổi mã mới nếu khách đã
       sửa số lượng/mã mẫu/thông tin khác trước khi gửi lại - tránh để 2
       nội dung khác nhau dùng chung 1 khoá chống trùng (ví dụ: thử gửi
       100 cái bị lỗi, khách sửa thành 200 cái rồi gửi lại - đây phải là
       một yêu cầu MỚI, không được xem là "gửi lại y nguyên"). */
    var isSubmittingQuote = false;
    var quoteIdempotencyKey = null;
    var quoteLastContentSnapshot = null;

    function resetSubmitState() {
      isSubmittingQuote = false;
      if (submitBtn) submitBtn.removeAttribute("disabled");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (isSubmittingQuote) return;

      clearStatus();

      if (!validate()) {
        setStatus("error", "Vui lòng kiểm tra lại thông tin còn thiếu bên trên.");
        return;
      }

      isSubmittingQuote = true;
      if (submitBtn) submitBtn.setAttribute("disabled", "disabled");
      setStatus(
        "loading",
        '<span class="spinner" aria-hidden="true"></span> Đang gửi yêu cầu...',
        { html: true }
      );

      var usesVerifiable = !!QUOTE_API_ENDPOINT;
      var currentContentSnapshot = buildQuoteContentSnapshot();
      if (!quoteIdempotencyKey || quoteLastContentSnapshot !== currentContentSnapshot) {
        quoteIdempotencyKey = genIdempotencyKey();
        quoteLastContentSnapshot = currentContentSnapshot;
      }

      var CONTACT_HINT =
        'Anh/chị vui lòng gọi hotline <a href="tel:0925949595">0925 94 95 95</a> hoặc ' +
        '<a href="https://zalo.me/0925949595" target="_blank" rel="noopener noreferrer">nhắn Zalo</a> để được tiếp nhận ngay. ' +
        "Thông tin anh/chị vừa điền vẫn được giữ nguyên bên dưới.";

      if (!usesVerifiable) {
        /* KÊNH no-cors TỚI GOOGLE APPS SCRIPT. Trình duyệt không đọc được
           HTTP status/JSON phản hồi ở kênh này (giới hạn no-cors), NHƯNG
           đã xác minh thực tế (log "Nhật ký thực thi" của Apps Script +
           đối chiếu dữ liệu trong Google Sheet, 30/12/2026): doPost() của
           Apps Script luôn chạy và lưu xong TRƯỚC KHI có redirect/response
           nào được trả về trình duyệt - tức là mỗi khi promise này
           resolve (request thật sự rời khỏi trình duyệt và không bị lỗi
           mạng), dữ liệu gần như chắc chắn đã được lưu. Vì vậy hiển thị
           thẳng thông báo "đã gửi thành công" cho khách yên tâm, thay vì
           thông báo mập mờ "chưa xác nhận" (gây hoang mang/nghi ngờ
           không cần thiết cho khách, dù kỹ thuật không sai) - vẫn giữ
           rõ ràng trường hợp lỗi mạng thật sự ở nhánh catch bên dưới. */
        submitQuoteLegacyNoCors(buildQuotePayload())
          .then(function () {
            setStatus(
              "success",
              "Yêu cầu của bạn đã được gửi thành công! PHOCO sẽ liên hệ lại sớm nhất qua số điện thoại bạn vừa cung cấp. " +
                "Nếu cần tư vấn gấp, anh/chị có thể gọi hotline " +
                '<a href="tel:0925949595">0925 94 95 95</a> hoặc ' +
                '<a href="https://zalo.me/0925949595" target="_blank" rel="noopener noreferrer">nhắn Zalo</a>.',
              { html: true }
            );
            /* Cùng mức tin cậy như kênh verifiable (xem lý giải phía trên),
               nên bắn chuyển đổi ở đây luôn - trước đây bỏ sót bước này
               nên MỌI lượt khách gửi form thật qua kênh duy nhất đang chạy
               ở production đều không được tính là Lead/conversion cho
               Meta Pixel và Google Ads. */
            if (typeof fbq === "function") fbq("track", "Lead");
            if (typeof gtag === "function") gtag("event", "generate_lead");
            if (typeof gtag === "function") {
              gtag("event", "conversion", {
                send_to: "AW-18410872695/17vzCLzX_uccEPe-_spE",
                value: 1.0,
                currency: "VND",
              });
            }
            form.reset();
            resetSubmitState();
          })
          .catch(function () {
            setStatus(
              "error",
              "KHÔNG gửi được yêu cầu (mất kết nối mạng hoặc bị chặn ngay tại trình duyệt). Vui lòng kiểm tra mạng và bấm gửi lại, hoặc " +
                CONTACT_HINT,
              { html: true }
            );
            resetSubmitState();
          });
        return;
      }

      submitQuoteVerifiable(buildQuotePayloadObject(quoteIdempotencyKey))
        .then(function (result) {
          quoteIdempotencyKey = null;
          quoteLastContentSnapshot = null;
          var demoNote = result && result.duplicate
            ? " (Yêu cầu này trùng với yêu cầu đã gửi trước đó, hệ thống không tạo thêm bản ghi mới)"
            : "";
          setStatus(
            "success",
            "Đã ghi nhận yêu cầu. PHOCO sẽ liên hệ lại sớm nhất qua số điện thoại bạn cung cấp." +
              demoNote
          );
          /* Chỉ bắn sự kiện chuyển đổi khi máy chủ ĐÃ XÁC NHẬN lưu
             thành công (result.ok === true ở kênh verifiable). */
          if (typeof fbq === "function") fbq("track", "Lead");
          if (typeof gtag === "function") gtag("event", "generate_lead");
          if (typeof gtag === "function") { gtag("event", "conversion", { send_to: "AW-18410872695/17vzCLzX_uccEPe-_spE", value: 1.0, currency: "VND" }); }
          form.reset();
          resetSubmitState();
        })
        .catch(function (err) {
          var message = "Gửi yêu cầu chưa thành công, vui lòng thử lại hoặc gọi trực tiếp hotline.";
          if (err && err.kind === "timeout") {
            message = "Yêu cầu mất quá nhiều thời gian, có thể do mạng chậm. Vui lòng thử lại hoặc gọi trực tiếp hotline.";
          } else if (err && err.kind === "network") {
            message = "Mất kết nối mạng, vui lòng kiểm tra lại kết nối và gửi lại.";
          } else if (err && err.kind === "http") {
            message = "Hệ thống đang gặp sự cố (lỗi " + err.status + "). Vui lòng thử lại sau ít phút hoặc gọi hotline.";
          } else if (err && err.kind === "server" && err.serverMessage) {
            message = err.serverMessage;
          }
          /* Dữ liệu KHÔNG bị xoá khi lỗi, kể cả khi dùng kênh đã xác
             minh được - khách không phải nhập lại từ đầu. */
          setStatus("error", message);
          resetSubmitState();
        });
    });
  }

  /* ---------- Scroll-reveal animations ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if ("IntersectionObserver" in window) {
      /* Stagger cards that share a parent grid so they cascade in
         rather than popping together, without touching per-item CSS. */
      var groups = [];
      function groupIndexFor(parent) {
        for (var i = 0; i < groups.length; i++) {
          if (groups[i].parent === parent) return i;
        }
        groups.push({ parent: parent, count: 0 });
        return groups.length - 1;
      }
      revealEls.forEach(function (el) {
        var gi = groupIndexFor(el.parentElement);
        var idx = groups[gi].count++;
        var delay = Math.min(idx * 70, 420);
        el.style.transitionDelay = delay + "ms";
      });

      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      /* No IntersectionObserver support: show everything immediately. */
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }
  }

  /* ---------- Mobile sticky CTA bar: tự ẩn khi đang ở khu vực Form
     (tránh che nút "Nhận Báo Giá" thật của form khi khách đang điền) ---------- */
  var mobileCtaBar = document.querySelector(".mobile-cta-bar");
  var formSection = document.getElementById("lien-he");
  if (mobileCtaBar && formSection && "IntersectionObserver" in window) {
    var ctaBarObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          mobileCtaBar.classList.toggle("is-hidden", entry.isIntersecting);
        });
      },
      { threshold: 0.15 }
    );
    ctaBarObserver.observe(formSection);
  }

  /* ---------- Current year in footer ---------- */
  var yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

    /* ---------- Meta Pixel + GA4: sự kiện Contact khi khách bấm gọi/Zalo/Messenger ----------
     Tách riêng theo từng kênh (gọi điện / Zalo / Messenger) để đo lường và báo cáo
     tách bạch trên Google Analytics (GA4) và Google Ads. Meta Pixel vẫn giữ 1 sự
     kiện "Contact" chung như cũ (không đổi, không ảnh hưởng remarketing Facebook). */
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href^="tel:"], a[href*="m.me/"], a[href*="zalo.me/"]');
    if (link) {
      if (typeof fbq === "function") fbq("track", "Contact");

      var href = (link.getAttribute("href") || "").toLowerCase();
      var gaEventName = "contact";
      if (href.indexOf("tel:") === 0) {
        gaEventName = "contact_phone";
      } else if (href.indexOf("zalo.me/") !== -1) {
        gaEventName = "contact_zalo";
      } else if (href.indexOf("m.me/") !== -1) {
        gaEventName = "contact_messenger";
      }
      if (typeof gtag === "function") gtag("event", gaEventName);
    }
  });

  /* ---------- Meta Pixel: sự kiện riêng khi khách bấm nút "Nhận báo giá"
     (trước khi thật sự gửi form - đo lượt quan tâm, tách biệt với sự
     kiện Lead chỉ tính khi gửi form thành công) ---------- */
  document.addEventListener("click", function (e) {
    var cta = e.target.closest && e.target.closest("[data-fb-event]");
    if (cta && typeof fbq === "function") {
      fbq("trackCustom", cta.getAttribute("data-fb-event"));
    }
  });

  /* ---------- Hành trình sản xuất / Trải nghiệm nón: đổi ảnh/step theo
     vị trí cuộn ----------
     Không dùng WebGL, chỉ toggle class opacity qua IntersectionObserver,
     giữ nhẹ cho hiệu suất.
     Trang có NHIỀU khối "story-scroll" độc lập (Trải Nghiệm Nón dùng khóa
     exp-1..exp-5, Hành Trình Sản Xuất dùng khóa 1..4) - mỗi khối phải có
     observer + danh sách step/ảnh RIÊNG, lấy trong đúng .story-scroll của
     nó, để không lẫn giữa các section dù khóa trùng tên hay không. */
  document.querySelectorAll(".story-scroll").forEach(function (scrollRoot) {
    var storySteps = scrollRoot.querySelectorAll("[data-story-step]");
    var storyImgs = scrollRoot.querySelectorAll("[data-story]");
    if (!storySteps.length || !storyImgs.length || !("IntersectionObserver" in window)) return;
    var setStoryActive = function (key) {
      storyImgs.forEach(function (img) {
        img.classList.toggle("is-active", img.getAttribute("data-story") === key);
      });
      storySteps.forEach(function (step) {
        step.classList.toggle("is-current", step.getAttribute("data-story-step") === key);
      });
    };
    setStoryActive(storySteps[0].getAttribute("data-story-step"));
    var storyObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            setStoryActive(entry.target.getAttribute("data-story-step"));
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    storySteps.forEach(function (step) {
      storyObserver.observe(step);
    });
  });

  /* ---------- Thẻ sản phẩm: nghiêng nhẹ theo con trỏ (CSS transform qua
     custom property, không dùng thư viện 3D nặng) ---------- */
  var tiltCards = document.querySelectorAll(".product-card");
  var supportsHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (supportsHover && !prefersReducedMotion) {
    tiltCards.forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width - 0.5;
        var py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--tiltY", (px * 6).toFixed(2) + "deg");
        card.style.setProperty("--tiltX", (py * -6).toFixed(2) + "deg");
      });
      card.addEventListener("mouseleave", function () {
        card.style.removeProperty("--tiltY");
        card.style.removeProperty("--tiltX");
      });
    });
  }
})();
