// home.js — home page: loads the cake cards from the database.
// fetch() that returns HTML: get_signature_cakes.php echoes ready-made cards.

function loadCakes(list, boxId) {
  const box = document.getElementById(boxId);
  fetch(`data/cakes-${list}.html`)
    .then((response) => {
      if (!response.ok) throw new Error('Network response was not ok.');
      return response.text();
    })
    .then((html) => {
      box.innerHTML = html;
      watchReveal(box); // slide the cards in, like the rest of the page
    })
    .catch((error) => {
      console.error('Error:', error);
      box.innerHTML = '<p class="loading">Cakes could not be loaded. Check that MySQL is running in XAMPP.</p>';
    });
}

loadCakes('new', 'new-arrivals');
loadCakes('best', 'bestsellers');

// "+" buttons on the cards put that cake in the bag
document.querySelectorAll('.products').forEach((box) => {
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-signature]');
    if (!button) return;
    const formData = new FormData();
    formData.append('signature_id', button.dataset.addSignature);
    button.disabled = true;
    addToBag(formData).finally(() => { button.disabled = false; });
  });
});
