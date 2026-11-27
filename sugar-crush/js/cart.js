// cart.js — the bag page.
// Loads the bag as HTML (fetch → cart_show.php) and changes it (fetch → cart_update.php).

const bag = document.getElementById('bag');
let bagOptions = null;

function showBag() {
  fetch('data/cart.html')
    .then((response) => {
      if (!response.ok) throw new Error('Network response was not ok.');
      return response.text();
    })
    .then((html) => {
      bag.innerHTML = html;
      CakeRender.drawAll(bag, bagOptions);
    })
    .catch((error) => {
      console.error('Error:', error);
      bag.innerHTML = '<p class="loading">Your bag could not be loaded.</p>';
    });
}

loadOptions()
  .then(({ byId }) => {
    bagOptions = byId;
    showBag();
  })
  .catch((error) => console.error('Error:', error));

// Plus, minus and remove buttons
bag.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cart]');
  if (!button) return;

  const formData = new FormData();
  formData.append('key', button.dataset.key);
  formData.append('action', button.dataset.cart);

  fetch('cart_update.php', { method: 'POST', body: formData })
    .then((response) => response.json())
    .then((data) => {
      if (data.status === 'success') {
        updateBagCount(data.count);
        showBag();
      } else {
        showToast(data.message, true);
      }
    })
    .catch((error) => console.error('Error:', error));
});
