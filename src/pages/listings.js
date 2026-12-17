import { $ } from '../common.js';
import { loadAllPGs, cardHTML, enableDemoContact } from '../listings.js';

const form = $('searchForm');
const grid = $('pgContainer');
let all = [];

// Filters live in the URL (?q=…&max=…&sort=…) so searches from the home page and shared links work
const params = new URLSearchParams(location.search);
$('locationSearch').value = params.get('q') || '';
if ([...$('budgetSearch').options].some(o => o.value === params.get('max'))) $('budgetSearch').value = params.get('max');
if ([...$('sortBy').options].some(o => o.value === params.get('sort'))) $('sortBy').value = params.get('sort');

const SORTS = {
  price: (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  dist: (a, b) => a.dist - b.dist,
};

function render() {
  const text = $('locationSearch').value.trim().toLowerCase();
  const budget = $('budgetSearch').value;
  const max = budget === 'all' ? Infinity : Number(budget);
  const sort = SORTS[$('sortBy').value];

  let list = all.filter(p =>
    (text === '' || (p.name + ' ' + p.area).toLowerCase().includes(text)) && Number(p.price) <= max);
  if (sort) list = [...list].sort(sort);

  grid.innerHTML = list.map(cardHTML).join('');
  $('noResults').classList.toggle('hidden', list.length > 0);
  $('resultCount').textContent = 'Showing ' + list.length + (list.length === 1 ? ' PG listing' : ' PG listings');
}

function syncURL() {
  const p = new URLSearchParams();
  const q = $('locationSearch').value.trim();
  if (q) p.set('q', q);
  if ($('budgetSearch').value !== 'all') p.set('max', $('budgetSearch').value);
  if ($('sortBy').value !== 'recommended') p.set('sort', $('sortBy').value);
  history.replaceState(null, '', location.pathname + (p.size ? '?' + p : ''));
}

form.addEventListener('submit', e => { e.preventDefault(); syncURL(); render(); });
$('budgetSearch').addEventListener('change', () => { syncURL(); render(); });
$('sortBy').addEventListener('change', () => { syncURL(); render(); });
$('resetFilters').addEventListener('click', () => {
  form.reset(); $('sortBy').value = 'recommended'; syncURL(); render();
});

enableDemoContact(grid);
loadAllPGs().then(list => { all = list; render(); });
