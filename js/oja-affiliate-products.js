/* LosOja Jumia affiliate catalogue.
   Prices are indicative and may change on Jumia. Keep this list separate
   from customer/seller listings. Only use JForce-generated affiliate URLs. */
(function () {
  "use strict";

  const products = [
    { title: "EASYPIE 20,000mAh Power Bank", category: "Phones & Accessories", price: 7644, emoji: "🔋", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/83/7520914/1.jpg?1438", url: "https://jmia.io/mG0rFgj" },
    { title: "SILVER CREST 2L Industrial 8500W Food Crusher Blender With 2 Jar", category: "Home & Kitchen", price: 19995, emoji: "🥤", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/16/9080814/1.jpg?9815", url: "https://jmia.io/DnZr2B9" },
    { title: "HANSEN 18-inch Industrial Standing Fan", category: "Home & Appliances", price: 17335, emoji: "🌀", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/93/7026814/1.jpg?2243", url: "https://jmia.io/jG1uvBC" },
    { title: "HANSEN 1000W Electric Iron", category: "Home & Appliances", price: 6350, emoji: "♨️", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/41/4712814/1.jpg?2558", url: "https://jmia.io/9C7ZWGi" },
    { title: "SILVER CREST 8L Extra Large Digital Air Fryer", category: "Home & Kitchen", price: 31065, emoji: "🍟", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/70/7705814/1.jpg?8840", url: "https://jmia.io/y72AgLC" },
    { title: "Syinix 2.2L Electric Kettle - Silver SKE22U1", category: "Home & Kitchen", price: 6145, emoji: "🫖", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/33/1149363/1.jpg?4917", url: "https://jmia.io/zTl94sY" },
    { title: "NIVEA Dry Impact Roll-on For Men, 72h - 50ml (Pack of 3)", category: "Health & Beauty", price: 4375, emoji: "🧴", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/24/9523401/1.jpg?4788", url: "https://jmia.io/WPGk6w6" },
    { title: "Boscon Auto Ignition 2-Burner Table Top Gas Cooker", category: "Home & Kitchen", price: 16595, emoji: "🔥", image: "https://ng.jumia.is/unsafe/fit-in/680x680/filters:fill(white)/product/70/2526404/1.jpg?4056", url: "https://jmia.io/Wt5SVP9" },
    { title: "Samsung Galaxy A07 6.7-inch, 4GB RAM / 64GB ROM - Black", category: "Phones & Accessories", price: 169999, emoji: "📱", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/58/3416104/1.jpg?8232", url: "https://jmia.io/RyXq7v7" },
    { title: "Itel 20,000mAh Dual Output Fast Charging Power Bank (Star 200)", category: "Phones & Accessories", price: 15720, emoji: "🔋", image: "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/74/523389/1.jpg?8921", url: "https://jmia.io/DDzwfBH" }
  ];

  function escape(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function formatNaira(value) {
    return "₦" + Number(value).toLocaleString("en-NG");
  }

  function init() {
    const grid = document.getElementById("ojaAffiliateProducts");
    const search = document.getElementById("ojaAffiliateSearch");
    const filter = document.getElementById("ojaAffiliateCategory");
    const count = document.getElementById("ojaAffiliateCount");
    if (!grid || !search || !filter) return;

    const categories = ["All", ...new Set(products.map(item => item.category))];
    filter.innerHTML = categories.map(category =>
      '<option value="' + escape(category) + '">' + escape(category) + '</option>'
    ).join("");

    function render() {
      const term = search.value.trim().toLowerCase();
      const selected = filter.value;
      const visible = products.filter(item => {
        const matchesCategory = selected === "All" || item.category === selected;
        const matchesSearch = !term || (item.title + " " + item.category).toLowerCase().includes(term);
        return matchesCategory && matchesSearch;
      });

      count.textContent = visible.length + " of " + products.length + " products";
      if (!visible.length) {
        grid.innerHTML = '<div class="oja-empty">No affiliate products match your search.</div>';
        return;
      }

      grid.innerHTML = visible.map(item => `
        <article class="oja-affiliate-card">
          <div class="oja-affiliate-art" aria-hidden="true">${item.image
            ? '<img src="' + escape(item.image) + '" alt="' + escape(item.title) + '" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain" data-fallback="' + escape(item.emoji) + '">'
            : escape(item.emoji)}</div>
          <div class="oja-affiliate-card-body">
            <span class="oja-affiliate-category">${escape(item.category)}</span>
            <h3>${escape(item.title)}</h3>
            <div class="oja-affiliate-price">${formatNaira(item.price)}</div>
            <a class="oja-affiliate-button" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer sponsored">View on Jumia ↗</a>
          </div>
        </article>
      `).join("");

      grid.querySelectorAll(".oja-affiliate-art img").forEach(image => {
        image.addEventListener("error", function () {
          const fallback = this.dataset.fallback || "🛍️";
          const art = this.parentElement;
          this.remove();
          art.textContent = fallback;
        }, { once: true });
      });
    }

    search.addEventListener("input", render);
    filter.addEventListener("change", render);
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
