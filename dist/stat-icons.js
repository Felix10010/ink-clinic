// Original 16px silhouettes shared by the forge and circuit workbench.
const PIXELS={
 damage:'M11 1h4v4l-7 7-2-2zM2 9h2l6 6H7l-2-2-2 2-2-2 2-2z',
 rate:'M8 1h3L8 6h5L5 15l2-7H3z',
 crit:'M6 1h4v3h3v3h2v3h-2v3h-3v3H6v-3H3V9H1V7h2V4h3zm1 4v2H5v2h2v2h2V9h2V7H9V5z',
 critDamage:'M1 1h4v4H1zm10 10h4v4h-4zM11 1h4L5 15H1z',
 range:'M1 2h2v3h2V3h2v2h2V3h2v2h2V2h2v12H1zm2 5v5h10V7z',
 charge:'M5 1h6v2H5zM3 4h10v11H3zm2 2v7h6V6zM7 7h2v5H7z',
 ammo:'M3 4h10v11H3zm2-3h2v3H5zm4 0h2v3H9zM5 6v7h2V6zm4 0v7h2V6z',
 spread:'M7 12h2v3H7zM1 2h2v3H1zm12 0h2v3h-2zM4 5h2v3H4zm6 0h2v3h-2zM7 8h2v3H7z',
 reload:'M3 1h10v2h2v6h-2V4H5v3H1V3h2zm8 8h4v4h-2v2H3v-2H1V7h2v5h8z',
 bullet:'M6 1h4v2h2v10H4V3h2zM4 14h8v2H4z',
 slots:'M1 2h14v12H1zm2 2v8h3V4zm5 0v8h5V4z',
 coin:'M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2zm2 3v8h2V4z',
 health:'M2 3h4v2h4V3h4v8h-2v2h-2v2H6v-2H4v-2H2z',
 speed:'M8 1h4v3H8zM5 5h6v3h3v2H9V8H7v3H5v4H2v-5h3z',
 ink:'M7 1h2v3h2v3h2v6h-2v2H5v-2H3V7h2V4h2z',
 armor:'M7 1h2v2h5v7h-2v3h-2v2H6v-2H4v-3H2V3h5zm0 4v7h2V5z',
 body:'M3 1h5v4h2v3h4v7H5v-3H2V5h1zM7 9v4h5V9z',
 weapon:'M1 4h12v2h2v3h-5v6H6V9H1zm1-3h8v2H2z',
};
export function statIcon(name){return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${PIXELS[name]||PIXELS.slots}"/></svg>`;}
export function renderStatGrid(container,entries,className=''){
 container.replaceChildren();container.classList.add('stat-grid');if(className)container.classList.add(className);
 for(const item of entries){const tile=document.createElement('div');tile.className='stat-tile';const icon=document.createElement('span');icon.className='stat-glyph';icon.innerHTML=statIcon(item.icon);const copy=document.createElement('span');copy.className='stat-copy';const label=document.createElement('small');label.textContent=item.label;const value=document.createElement('b');value.textContent=String(item.value);if(item.unit){const unit=document.createElement('em');unit.textContent=item.unit;value.append(unit);}copy.append(label,value);tile.append(icon,copy);container.append(tile);}
 return container;
}
