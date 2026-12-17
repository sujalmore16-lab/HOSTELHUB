import { $ } from '../common.js';
import { loadAllPGs, cardHTML, enableDemoContact } from '../listings.js';

// Featured: newest owner PGs first, topped up with samples
const grid = $('featured');
enableDemoContact(grid);
loadAllPGs().then(list => { grid.innerHTML = list.slice(0, 3).map(cardHTML).join(''); });
