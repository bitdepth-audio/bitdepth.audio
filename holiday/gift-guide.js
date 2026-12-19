const checkout=document.createElement('div');checkout.className='magic-checkout';
checkout.innerHTML='<h3>Personalized magic · $0.99</h3><p>Buy a digital art and sound commission. Add your theme and recipient to the Shopify order note for delivery by email.</p><button class="panel-btn" id="buyMagic">Buy experience ↗</button><p><a href="https://shop.bitdepth.audio/products/bitdepth-audio-gift-card">Bitdepth gift cards ↗</a></p>';
document.querySelector('.experience > div').append(checkout);
checkout.querySelector('#buyMagic').onclick=()=>{let e=window.holidayExperience(),fragment=new URLSearchParams({seed:e.seed,occasion:e.occasion,for:e.recipient}).toString();
 let note='Frostlight experience | '+e.occasion+' | Seed '+e.seed+' | Recipient '+e.recipient+' | Link '+location.origin+location.pathname+'#'+fragment;
 let u=new URL('https://shop.bitdepth.audio/cart/72094156554262:1');u.searchParams.set('note',note);location.href=u.href};
