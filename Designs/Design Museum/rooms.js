/**
 * The rooms, in walking order. Each `id` has an exhibit of the same name in exhibits/, or a `picture`
 * (with its `alt` text) that hangs in the frame until there is one. README.md says how to add a room.
 */
export const ROOMS = [
  {
    id: "light",
    title: "One Light For The Whole Page",
    from: "Black Hole",
    credit: "based on a template by Sanidhya Kumar Verma",
    wall: "#7a62b8",
    frame: "#120b22",
    thumb: '<rect width="60" height="44" fill="#0a0618"/><path d="M0 7h60" stroke="#b49bff" stroke-width="2"/><path d="M14 6c4 24 28 24 32 0" fill="none" stroke="#f3dcff" stroke-width="5"/>',
    idea: "A glowing ring hangs over the top edge, and everything under it is lit from there. Move your mouse and the light moves too.",
    borrow: "Pick one light source, then let every edge and shadow agree with it.",
    avoid: "A new moving background in every section. They compete.",
    recipe: `/* One light: move --lx (0 to 1) with the mouse */
.card {
  background: radial-gradient(120% 90% at calc(var(--lx, 0.5) * 100%) -30%, #7a5cff66, transparent), #120c26;
  border-top: 1px solid #d9c8ff88;
  box-shadow: calc((0.5 - var(--lx, 0.5)) * 40px) 24px 40px #0009;
}`,
  },
  {
    id: "wipe",
    title: "The Staggered Page Wipe",
    from: "Techno Explosion",
    credit: "based on a template by Sanidhya Kumar Verma",
    wall: "#f5b3c0",
    frame: "#f13024",
    thumb: '<rect width="60" height="44" fill="#131424"/><path d="M0 0h34l-8 44H0z" fill="#4b3792"/><path d="M0 0h24l-8 44H0z" fill="#6c50c9"/><circle cx="46" cy="22" r="8" fill="#f13024"/>',
    idea: "Three sheets of colour sweep past, one just behind the other, and the page changes while it is covered.",
    borrow: "Swap the page while nobody can see it, and keep the whole wipe under a second.",
    avoid: "Playing it on every click. It is a treat for big changes.",
    recipe: `/* Three of these over the page: <i class="sheet" style="--i: 0">, then 1 and 2 */
.sheet { position: absolute; inset: 0; translate: -101% 0; }
.is-turning .sheet { animation: sweep 0.8s cubic-bezier(0.7, 0, 0.2, 1) calc(var(--i, 0) * 0.09s) both; }
@keyframes sweep {
  45%, 55% { translate: 0 0; }   /* change the page here */
  100% { translate: 101% 0; }
}`,
  },
  {
    id: "colour",
    title: "One Colour, Everywhere",
    from: "Fancy Green",
    wall: "#c4d98d",
    frame: "#fdfdf6",
    thumb: '<rect width="60" height="44" fill="#d6efe0"/><rect width="60" height="14" y="30" fill="#8fcfab"/><path d="M22 34c-3-16 19-16 16 0z" fill="#1c7a4d"/><circle cx="30" cy="20" r="2.500" fill="#0c4228"/>',
    idea: "One hue runs through the page, down to the object in the picture. Even the greys carry a little of it.",
    borrow: "Tint the greys. Switch it off here and see how flat the page gets.",
    avoid: "Choosing the photo first and the palette later.",
    recipe: `:root {
  --hue: 155;
  --page: oklch(0.96 0.02 var(--hue));
  --line: oklch(0.86 0.03 var(--hue));   /* a grey, with a little hue */
  --ink: oklch(0.27 0.05 var(--hue));
  --main: oklch(0.52 0.14 var(--hue));
}`,
  },
  {
    id: "photo",
    title: "Your Picture On The Product",
    from: "CaseCobra",
    wall: "#a6d2ef",
    frame: "#21303f",
    thumb: '<rect width="60" height="44" fill="#f4f8fb"/><rect x="20" y="5" width="20" height="36" rx="5" fill="#ff8d5c" stroke="#21303f" stroke-width="2"/><circle cx="27" cy="12" r="3" fill="#21303f"/><path d="m21 34 7-9 6 6 5-5v9z" fill="#2f7d6b"/>',
    idea: "A phone case with a see-through middle. Any picture slides in behind it, so the shopper sees their own case at once.",
    borrow: "One frame image over any photo gives you endless previews.",
    avoid: "Made-up star ratings beside it.",
    recipe: `<div class="case">
  <img class="case__photo" src="any-photo.jpg" alt="">
  <img class="case__frame" src="phone-with-a-hole.png" alt="">
</div>
.case { position: relative; }
.case__photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.case__frame { position: relative; pointer-events: none; }`,
  },
  {
    id: "mascot",
    title: "A Mascot For Quiet Moments",
    from: "Digital Hippo",
    wall: "#f8d66d",
    frame: "#ffffff",
    thumb: '<rect width="60" height="44" fill="#eaf1ff"/><ellipse cx="30" cy="30" rx="17" ry="11" fill="#7d93b8"/><ellipse cx="30" cy="19" rx="11" ry="10" fill="#8fa5c9"/><circle cx="25" cy="17" r="1.800" fill="#1d2b45"/><circle cx="35" cy="17" r="1.800" fill="#1d2b45"/><circle cx="25" cy="29" r="1.500" fill="#4d6186"/><circle cx="35" cy="29" r="1.500" fill="#4d6186"/>',
    idea: "The shop stays plain. The hippo only turns up when a page would feel empty: no items, or an order just sent.",
    borrow: "Save the character for empty, waiting and thank-you pages.",
    avoid: "Putting it on every page, where it stops being a surprise.",
    recipe: `// Three quiet moments, three poses
if (cart.length === 0) show("asleep-in-the-basket")
if (justOrdered) show("carrying-the-parcel")
// Anywhere else: no mascot`,
  },
  {
    id: "toys",
    title: "Toys That Knock Back",
    from: "3D Svelte Portfolio",
    wall: "#f9b98a",
    frame: "#27406b",
    thumb: '<rect width="60" height="44" fill="#dfe9f7"/><path d="m30 9 12 12-12 14-12-14z" fill="#6a4be0"/><circle cx="12" cy="31" r="6" fill="#f4603e"/><circle cx="49" cy="13" r="5" fill="none" stroke="#1f9e85" stroke-width="4"/><rect x="42" y="30" width="13" height="7" rx="3.500" fill="#ffc233"/>',
    idea: "A big name and a handful of floating shapes. Poke one and it spins, changes colour and answers with a soft knock.",
    borrow: "Things that answer a click. People poke every single one.",
    avoid: "Sound with no way to turn it off.",
    recipe: `// A soft knock, no sound file needed
function knock(audio, pitch) {
  const tone = audio.createOscillator(), volume = audio.createGain()
  tone.frequency.setValueAtTime(pitch, audio.currentTime)
  tone.frequency.exponentialRampToValueAtTime(pitch / 2, audio.currentTime + 0.12)
  volume.gain.setValueAtTime(0.25, audio.currentTime)
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18)
  tone.connect(volume).connect(audio.destination)
  tone.start(); tone.stop(audio.currentTime + 0.2)
}`,
  },
  {
    id: "rules",
    title: "Rules That Tick Themselves Off",
    from: "Animated Login Form",
    wall: "#9bdcc3",
    frame: "#5b2a86",
    thumb: '<rect width="60" height="44" fill="#fff"/><path d="M9 24h42" stroke="#d9d3e6" stroke-width="4" stroke-linecap="round"/><path d="M9 24h27" stroke="#8a4fd0" stroke-width="4" stroke-linecap="round"/><path d="M9 15h3m3 0h3m3 0h3m3 0h3" stroke="#2b1b3d" stroke-width="4" stroke-linecap="round"/><path d="m10 34 3 3 6-6" fill="none" stroke="#1f9e85" stroke-width="3"/>',
    idea: "The line under the field is the strength bar. Rules leave as soon as you meet them, so you only read what is missing.",
    borrow: "Answer while someone types, and no error message is needed.",
    avoid: "Showing every rule in red before anyone has typed.",
    recipe: `const rules = [
  ["12 characters", (p) => p.length >= 12],
  ["A capital letter", (p) => /\\p{Lu}/u.test(p)],
  ["A number", (p) => /\\d/.test(p)],
  ["A symbol", (p) => /[^\\p{L}\\d\\s]/u.test(p)],
]
const missing = rules.filter(([, isMet]) => !isMet(field.value))
line.style.scale = \`\${1 - missing.length / rules.length} 1\``,
  },
  {
    id: "camera",
    title: "Saved Camera Shots",
    from: "Apple Homepage",
    credit: "rebuilt from a JavaScript Mastery tutorial",
    wall: "#c9b8f7",
    frame: "#0e0e12",
    thumb: '<rect width="60" height="44" fill="#141418"/><rect x="13" y="13" width="34" height="22" rx="5" fill="#e8553a"/><circle cx="30" cy="24" r="8" fill="#22222a" stroke="#f3e9dc" stroke-width="2"/><rect x="18" y="9" width="8" height="4" fill="#f3e9dc"/>',
    idea: "The object stays and the camera moves. Scroll over the picture to fly between three saved shots, then take hold of it yourself.",
    borrow: "Save each shot as two points: where you stand and where you look.",
    avoid: "Several pinned sections in a row. It feels stuck.",
    recipe: `const shots = [
  { stand: [2.6, 1.1, 4.6], look: [0, 0, 0] },
  { stand: [0.5, 0.2, 2.5], look: [0, 0, 0.4] },
  { stand: [-1.6, 3.4, 2.2], look: [0, 0.4, 0] },
]
// Every frame: drift towards the wanted shot, so it feels heavy
const ease = 1 - Math.exp(-3 * seconds)
camera.stand = mix(camera.stand, wanted.stand, ease)
camera.look = mix(camera.look, wanted.look, ease)`,
  },
  {
    id: "pour",
    title: "Scrolling Pours The Drink",
    from: "GSAP Drinks",
    credit: "rebuilt from a JavaScript Mastery tutorial",
    wall: "#ec8f6e",
    frame: "#f2c14e",
    thumb: '<rect width="60" height="44" fill="#123f3a"/><path d="m20 8 4 30h12l4-30z" fill="#ffffff33" stroke="#fff" stroke-width="1.500"/><path d="m22 20 2.500 17h11L38 20z" fill="#f2a53b"/><circle cx="40" cy="9" r="6" fill="#ffe27a"/>',
    idea: "Nothing moves unless you do. Scroll over the glass to fill it, and scroll back to empty it.",
    borrow: "Tie one moving thing to the scroll and keep the rest still.",
    avoid: "Slow entrances on top of it. The scroll is the animation.",
    recipe: `// The picture is a function of one number, never of time
scene.addEventListener("wheel", (e) => {
  poured = Math.min(1, Math.max(0, poured + e.deltaY / 1600))
  draw(poured)
})
// For a video, encode every frame as a keyframe, then:
video.currentTime = poured * video.duration`,
  },
  {
    id: "snow",
    title: "Snow On The Edge",
    from: "Snow Drift",
    wall: "#bfd9e8",
    frame: "#8a5f3c",
    thumb: '<rect width="60" height="44" fill="#1a1a19"/><rect x="11" y="23" width="38" height="15" rx="4" fill="#3b3b38"/><path d="M9 25c4-8 9-5 13-7s9 1 13 1 9-3 16 6z" fill="#f3f2ed"/><circle cx="15" cy="9" r="1.500" fill="#fff"/><circle cx="42" cy="7" r="1.500" fill="#fff"/><circle cx="31" cy="12" r="1.200" fill="#fff"/>',
    idea: "Weather that lands on the page. Drag across the drift to roll a snowball, then drop it over the side.",
    borrow: "Decoration that touches the layout feels real.",
    avoid: "Flakes so thick that they hide the words.",
    recipe: `<script src="snow-pile.js"></script>
<script>
  const pile = createSnowPile({
    host: document.querySelector(".scene"),  // what the snow covers
    card: document.querySelector(".card"),   // what it settles on
    zone: document.querySelector(".grab-zone"),
  })
  pile.addSnow(10)
</script>`,
  },
  {
    id: "cart",
    title: "Into The Cart",
    from: "Slam Dunk 3D Style",
    wall: "#8fa6d6",
    frame: "#ff7a2f",
    thumb: '<rect width="60" height="44" fill="#0d0f14"/><rect width="60" height="9" fill="#23252c"/><circle cx="20" cy="27" r="9" fill="#e0702f"/><path d="M11 27h18M20 18v18M14 20c4 4 4 10 0 14M26 20c-4 4-4 10 0 14" fill="none" stroke="#1a0d05" stroke-width="1.200"/><path d="M27 19C33 4 44 2 50 5" fill="none" stroke="#ffd166" stroke-width="1.500" stroke-dasharray="2 2.500"/><circle cx="52" cy="4.500" r="3" fill="#ff7a2f"/>',
    idea: "Press Add To Cart and the ball leaves the 3D stage for the cart in the header, on a curve, shrinking and spinning as it goes.",
    borrow: "Find both ends at click time: project the 3D point, measure the cart icon.",
    avoid: "A straight line, or a button that locks until the flight lands.",
    recipe: `// Start: the ball's 3D centre on screen. End: the cart icon, measured now.
const p = ball.getWorldPosition(new THREE.Vector3()).project(camera)
const from = { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }
const box = cartIcon.getBoundingClientRect()
const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
// The top of the curve grows with the screen but never leaves it
const bend = { x: (from.x + to.x) / 2, y: Math.max(16, Math.min(from.y, to.y) - innerHeight * 0.22) }
// Each frame, with e eased from 0 to 1:
const u = 1 - e
clone.style.translate = \`\${u*u*from.x + 2*u*e*bend.x + e*e*to.x}px \${u*u*from.y + 2*u*e*bend.y + e*e*to.y}px\`
clone.style.scale = 1 - e * 0.86`,
  },
  {
    id: "desktop",
    title: "A Desktop For A Homepage",
    from: "the jsmfolio portfolio",
    credit: "a demo site by JavaScript Mastery",
    wall: "#e39bc6",
    frame: "#cdd2dc",
    thumb: '<rect width="60" height="44" fill="#3a2bb8"/><path d="M0 30C16 20 30 34 60 12v32H0z" fill="#0a3aa8"/><rect width="60" height="5" fill="#b9b6e6"/><rect x="9" y="9" width="31" height="19" rx="2.500" fill="#fff"/><circle cx="13" cy="12.500" r="1.300" fill="#ff6157"/><circle cx="17" cy="12.500" r="1.300" fill="#ffc030"/><circle cx="21" cy="12.500" r="1.300" fill="#2acb42"/><rect x="12" y="35" width="36" height="7" rx="2.500" fill="#8f9fe0"/><rect x="15" y="35.500" width="5" height="5" rx="1.500" fill="#71cdf5"/><rect x="22" y="33.500" width="6.500" height="6.500" rx="1.800" fill="#1e1e1e"/><rect x="30" y="30" width="9" height="9" rx="2.500" fill="#fff"/><rect x="41" y="34.500" width="5.500" height="5.500" rx="1.600" fill="#ffc030"/>',
    idea: "The whole site is a computer screen, with a dock and windows you can move. Letters and icons swell as you come near.",
    borrow: "One curve for everything that swells, so the word and the dock feel alike.",
    avoid: "Folders that only a mouse can open. Make them real buttons.",
    recipe: `// One curve: 1 at the pointer, almost 0 two reaches away
const swell = (distance, reach) => Math.exp(-((distance / reach) ** 2))

// letters is an array of spans, one per letter. Measure them at rest, or they chase their own movement,
// and again after a resize
await document.fonts.ready
const middles = letters.map((el) => {
  const box = el.getBoundingClientRect()
  return box.left + box.width / 2
})
// Needs a variable font, such as Georama, and in CSS: .letter { transition: font-weight 0.2s }
title.onpointermove = (e) =>
  letters.forEach((el, i) => (el.style.fontWeight = 400 + 500 * swell(e.clientX - middles[i], 140)))
title.onpointerleave = () => letters.forEach((el) => (el.style.fontWeight = 400))
// The dock: the same curve with a reach of 60 drives
// transform: translateY(-15px * swell) scale(1 + 0.25 * swell)`,
  },
  {
    id: "studio",
    title: "Tap The Shoe To Colour It",
    from: "Kix x 3D Studio",
    wall: "#5fb3b0",
    frame: "#111111",
    thumb: '<rect width="60" height="44" fill="#f4f4f5"/><ellipse cx="30" cy="36" rx="23" ry="3" fill="#dcd6c6"/><path d="M10 30V15c3-3 5 1 9 1 3 0 4-3 7-3l12 8c6 1 12 3 12 9z" fill="#fff" stroke="#111" stroke-width="1"/><path d="M10 30V15c2-2 4-1 6 0l-1 15zM21 30l3-16.500 2-.500 12 8-3 9zM43 22.500c4 1 7 3 7 7.500h-8z" fill="#efbd48"/><path d="m27 16 4-2m-1 4 4-2m-1 4 4-2" stroke="#111" stroke-width="1.800" stroke-linecap="round"/><rect x="8.500" y="29" width="43" height="5.500" rx="2.700" fill="#fff" stroke="#111" stroke-width="1"/><rect x="4" y="5" width="6" height="18" rx="3" fill="#fff"/><circle cx="7" cy="8.500" r="1.700" fill="#efbd48"/><circle cx="7" cy="14" r="1.700" fill="#cf3a27"/><circle cx="7" cy="19.500" r="1.700" fill="#2f56d9"/>',
    idea: "The page is one 3D studio. Press Customize Now and the shoe comes to you, then tap its upper, sole or laces and pick a colour.",
    borrow: "Let the product be its own menu, and lend the page one accent: the colour in hand.",
    avoid: "Trusting that accent with text on it. Chalk and black need a stand-in.",
    recipe: `// Name each mesh after its part. A tap picks it, a drag only turns the shoe.
<mesh name="sole" onClick={(e) => {
  e.stopPropagation()
  if (e.delta < 6) setPart(e.object.name)
}}>
  <meshStandardMaterial color={colours.sole} />
</mesh>

// The page's accent is the colour in hand. White, grey and black have none to lend, so ink steps in.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const hue = rgb(colours[part])
const accent = Math.max(...hue) - Math.min(...hue) < 0.12 ? "#111111" : colours[part]
// White or ink on top, whichever reads better
const [r, g, b] = rgb(accent).map((v) => v ** 2.2)
const text = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#111111" : "#ffffff"
page.style.setProperty("--accent-dynamic", accent)
page.style.setProperty("--on-accent", text)`,
  },
]
