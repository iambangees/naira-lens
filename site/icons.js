/* Naira Lens icon registry — custom SVG icons, zero emoji UI (UMD). */
(function(root,factory){if(typeof module!=="undefined"&&module.exports)module.exports=factory();else root.NairaIcons=factory();})(typeof self!=="undefined"?self:this,function(){
"use strict";var F=' fill="currentColor" stroke="none"';
var ICONS={
lensSwap:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m20.6 20.6-4.7-4.7"/><path d="M7.2 9h6M11.2 6.8 13.4 9l-2.2 2.2M13.8 13.8H7.8M9.8 11.6l-2.2 2.2 2.2 2.2"/>',
bank:'<path d="m3 9 9-5.5L21 9Z"/><path d="M5 9.5V18M9.7 9.5V18M14.3 9.5V18M19 9.5V18M3.5 20.5h17M3.5 18h17"/>',
street:'<path d="M4 20.5 9.5 4M20 20.5 14.5 4M12 17.5v-2.2M12 12.8v-2.2M12 8.1V5.9"/><path d="M2.5 20.5h19"/>',
chart:'<path d="M4 4v16h16"/><path d="m7 15 3.5-4 3 2.5L18 8"/><path d="M14.8 8H18v3.2"/>',
trendUp:'<path d="m4 16 5-5 3.5 3.5L19 8"/><path d="M14.8 8H19v4.2"/>',
trendDown:'<path d="m4 8 5 5 3.5-3.5L19 16"/><path d="M14.8 16H19v-4.2"/>',
amount:'<rect x="3" y="6" width="18" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.8"/><path d="M6.2 9.2h.01M17.8 14.8h.01" stroke-width="2.4"/>',
copy:'<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5v-3A1.5 1.5 0 0 0 14 4H6A1.5 1.5 0 0 0 4.5 5.5v10A1.5 1.5 0 0 0 6 17h2.5"/>',
check:'<path d="m4.5 12.5 5 5L19.5 6.5"/>',
basket:'<path d="m5 9 3.2-5M19 9l-3.2-5"/><path d="M3.5 9h17l-1.6 9.2a2 2 0 0 1-2 1.8H7.1a2 2 0 0 1-2-1.8Z"/><path d="M8.5 13v3.5M12 13v3.5M15.5 13v3.5"/>',
briefcase:'<rect x="3" y="7.5" width="18" height="12.5" rx="2.4"/><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5M3 12.8h18"/>',
bag:'<path d="M6 8h12l1 12.5H5Z"/><path d="M9 8a3 3 0 0 1 6 0"/><path d="M9.5 13.5h5"/>',
chicken:'<path d="M7 20c-2.5-1-4-3.4-4-6.2C3 9.7 6.2 6 10.5 5.2L9.8 3l2.4 1.2L13.8 2l1 2.5c3 .8 5.2 3.4 5.2 6.6 0 2-.8 3.7-2.2 5"/><circle cx="15.8" cy="9" r="1"'+F+'/><path d="m19.8 10.5 2-1-1.2 2.4M8 20v1.5M13 20v1.5"/>',
car:'<path d="m5 16 1.4-5A2.5 2.5 0 0 1 8.8 9.2h6.4a2.5 2.5 0 0 1 2.4 1.8L19 16"/><path d="M3.5 16h17v3h-2.2M3.5 19h2.2M8.5 19h7"/><circle cx="7.5" cy="19" r="1.7"/><circle cx="16.5" cy="19" r="1.7"/>',
egg:'<path d="M12 3.2c3 0 6 6.2 6 10.3a6 6 0 1 1-12 0C6 9.4 9 3.2 12 3.2Z"/>',
ticket:'<path d="M4 7.5h16v3a2.5 2.5 0 0 0 0 5v3H4v-3a2.5 2.5 0 0 0 0-5Z"/><path d="M13.5 7.5v2M13.5 11v2M13.5 14.5v2" stroke-dasharray="1 2"/>',
signal:'<path d="M4 19.5v-4M8.6 19.5v-7.5M13.2 19.5V8.5M17.8 19.5V4.5" stroke-width="2.6"/>',
plate:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
scissors:'<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.1 7.6 20 19M8.1 16.4 20 5"/>',
bread:'<path d="M5 10.5A4.5 4.5 0 0 1 9.5 6h5A4.5 4.5 0 0 1 19 10.5c0 1.7-.9 3.1-2.3 3.9V20H7.3v-5.6C5.9 13.6 5 12.2 5 10.5Z"/><path d="m9.5 9.5 1.5 1.5M13 9.5l1.5 1.5"/>',
fuel:'<path d="M5 21V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V21"/><path d="M3.5 21h12M7.5 8h4v4h-4z"/><path d="M14 10l3 2.5V18a2 2 0 0 0 4 0V9.8L18.5 6.5"/>',
bus:'<rect x="4" y="3.5" width="16" height="14" rx="2.5"/><path d="M4 10.5h16M8 20.5v-3M16 20.5v-3"/><circle cx="8" cy="14.5" r="1"'+F+'/><circle cx="16" cy="14.5" r="1"'+F+'/>',
droplet:'<path d="M12 3.2S6.2 9.7 6.2 14a5.8 5.8 0 0 0 11.6 0C17.8 9.7 12 3.2 12 3.2Z"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8h.01" stroke-width="2.4"/>',
refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20.5 3.8v4.5H16"/>',
alert:'<path d="M12 3.5 2.8 20h18.4Z"/><path d="M12 9.5v5M12 17.4h.01" stroke-width="2.3"/>',
sparkles:'<path d="M11 3.5l1.7 5 5 1.7-5 1.7L11 17l-1.7-5.1-5-1.7 5-1.7Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
arrow:'<path d="M4 12h15M14 6l6 6-6 6"/>'
};
function icon(name,size){return '<svg class="ic" width="'+(size||20)+'" height="'+(size||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(ICONS[name]||ICONS.lensSwap)+'</svg>';}
function hydrate(scope){(scope||document).querySelectorAll('[data-icon]').forEach(function(el){el.innerHTML=icon(el.getAttribute('data-icon'),Number(el.getAttribute('data-icon-size'))||20);});}
return{ICONS:ICONS,icon:icon,hydrate:hydrate};
});
