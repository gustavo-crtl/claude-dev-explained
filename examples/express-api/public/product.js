// Loads the product reviews written by customers.
async function loadReviews(productId) {
  const response = await fetch(`/api/reviews/${productId}`);
  const reviews = await response.json();
  const list = document.getElementById("reviews");
  list.innerHTML = reviews.map((review) => `<li><b>${review.author}</b>: ${review.text}</li>`).join("");
}

loadReviews(new URLSearchParams(location.search).get("id"));
