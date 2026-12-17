import { api, esc } from './common.js';

export const FACILITIES = ['Wi-Fi','Food Available','Laundry','Security','Parking','AC Available','Furnished','Kitchen','Shared Room','Single Room','Bed'];
const IMG = id => 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=800&q=80';
const DEFAULT_IMG = IMG('photo-1555854877-bab0e564b8d5');

const SAMPLE_PGS = [
  {id:'s1',name:'Green Nest PG',area:'Akurdi',dist:1,price:5500,badge:'Budget Stay',fac:['Wi-Fi','Food Available','Bed'],img:IMG('photo-1555854877-bab0e564b8d5')},
  {id:'s2',name:'Comfort Living PG',area:'Nigdi Pradhikaran',dist:2,price:7000,badge:'Popular',fac:['Wi-Fi','Laundry','Security'],img:IMG('photo-1611892440504-42a792e24d32')},
  {id:'s3',name:'Student Paradise PG',area:'Akurdi',dist:1.5,price:4500,badge:'Affordable',fac:['Shared Room','Wi-Fi','Parking'],img:IMG('photo-1522771739844-6a9f6d5f14af')},
  {id:'s4',name:'Sunshine Boys PG',area:'Ravet',dist:3,price:6500,badge:'Furnished',fac:['Furnished','Wi-Fi','Food Available'],img:IMG('photo-1560185008-b033106af5c3')},
  {id:'s5',name:'Elite Comfort PG',area:'Nigdi',dist:2.5,price:9000,badge:'Premium',fac:['AC Available','Wi-Fi','Laundry'],img:IMG('photo-1616486338812-3dadae4b4ace')},
  {id:'s6',name:'Happy Homes PG',area:'Pimpri-Chinchwad',dist:2,price:6000,badge:'Student Stay',fac:['Wi-Fi','Kitchen','Parking'],img:IMG('photo-1600210492486-724fe5c67fb0')}
].map(p => ({...p, sample:true}));

/** Owner-added PGs first, then sample listings. */
export async function loadAllPGs() {
  let ownerPGs = [];
  try { ownerPGs = await api('/api/pgs'); } catch (e) { /* show samples only */ }
  return [...ownerPGs, ...SAMPLE_PGS];
}

export function cardHTML(p) {
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' ' + p.area + ' Pune');
  const img = `<img class="pg-image" src="${esc(p.img || DEFAULT_IMG)}" alt="${esc(p.name)}" loading="lazy">`;
  const contact = p.sample
    ? `<button class="contact-btn" data-demo="${esc(p.name)}">Contact</button>`
    : `<div><a class="contact-btn" href="tel:${esc(p.phone)}">Call</a><a class="contact-btn wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/91${esc(p.phone)}?text=${encodeURIComponent('Hi, I saw ' + p.name + ' on HostelHub. Is a bed available?')}">WhatsApp</a></div>`;
  return `<article class="pg-card">${img}
    <div class="pg-content">
      <div class="pg-title-row"><h3>${esc(p.name)}</h3>
        <span class="badge ${p.sample ? '' : 'owner'}">${p.sample ? esc(p.badge) + ' · Sample' : esc(p.badge)}</span></div>
      <p class="location">📍 ${esc(p.area)}, Pune<br>🎓 ${p.sample ? 'Sample distance' : 'Distance'}: ${esc(p.dist)} km from PCCOE</p>
      <div class="facilities">${p.fac.map(f => `<span class="facility">${esc(f)}</span>`).join('')}</div>
      <div class="pg-bottom">
        <div class="price">₹${Number(p.price).toLocaleString('en-IN')}<small>per month${p.sample ? ' (sample)' : ''}</small></div>
        ${contact}
      </div>
      <a class="map-btn" href="${map}" target="_blank" rel="noopener noreferrer">View on Map →</a>
    </div></article>`;
}

/** Sample listings have no real contact details; explain that when Contact is clicked. */
export function enableDemoContact(container) {
  container.addEventListener('click', e => {
    const b = e.target.closest('[data-demo]');
    if (b) alert('You selected: ' + b.dataset.demo + '\n\nThis is a sample listing.\nReal PGs added by owners show Call and WhatsApp buttons.');
  });
}
