// Ayyan Cattle Farm - Homepage JS

// Auto-submit filter form on dropdown change
document.addEventListener('DOMContentLoaded', () => {
  const filterForm = document.getElementById('filterForm');
  if (filterForm) {
    filterForm.querySelectorAll('select').forEach(sel => {
      sel.addEventListener('change', () => filterForm.submit());
    });
  }

  // Smooth scroll for hero CTA
  document.querySelectorAll('a[href="#available-animals"]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const target = document.getElementById('available-animals');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // FAQ accordion toggle
  window.toggleFaq = function(button) {
    const content = button.nextElementSibling;
    const icon = button.querySelector('.material-symbols-outlined');
    const isHidden = content.classList.contains('hidden');

    document.querySelectorAll('#faqAccordion > div > div').forEach(div => div.classList.add('hidden'));
    document.querySelectorAll('#faqAccordion button span.transform').forEach(span => span.classList.remove('rotate-180'));

    if (isHidden) {
      content.classList.remove('hidden');
      if (icon) icon.classList.add('rotate-180');
    }
  };

  // Mobile nav toggle
  window.togglePublicNav = function() {
    const nav = document.getElementById('publicMobileNav');
    if (nav) nav.classList.toggle('hidden');
  };
});
