/** Three designs that wear the picked colours and fonts. Every colour is a CSS variable from the palette. */
const lake = `<svg class="lake" viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect width="600" height="520" fill="var(--second)"/>
  <circle cx="430" cy="130" r="58" fill="var(--bright)"/>
  <path d="M0 300 130 130l80 90 90-130 130 170 70-70 100 110v120H0z" fill="var(--main)"/>
  <path d="m300 90-46 66 28 14 20-16 22 20 24-22z" fill="var(--bright)"/>
  <path d="M0 330l120-60 130 50 150-70 200 80v90H0z" fill="var(--deep)" opacity=".82"/>
  <path d="M0 350h600v170H0z" fill="var(--page)"/>
  <path d="M40 392h150M250 420h220M90 468h190M400 474h150" stroke="var(--main)" stroke-width="6" stroke-linecap="round" opacity=".5"/>
  <path d="M214 372h172c-8 34-26 48-50 48h-72c-24 0-42-14-50-48z" fill="var(--ink)"/>
  <path d="M300 362V218l74 144zM290 362V250l-54 112z" fill="var(--bright)"/>
</svg>`

export const SAMPLES = {
  website: {
    label: "Website",
    words: "A Quiet Morning On The Lake",
    html: () => `<div class="site">
      <div class="site__bar"><b data-head>Pinewater Boats</b><span>Boats</span><span>Prices</span><span>Find Us</span><i class="fill">Book</i></div>
      <div class="site__hero"><div><h2 data-head data-words></h2><p>Small wooden boats by the hour, from the first light until the café closes.</p><div class="site__buttons"><i class="fill">Book A Boat</i><i class="plain">See The Prices</i></div></div>${lake}</div>
      <ul class="site__prices"><li><b data-head>Rowing Boat</b><span>One hour, two seats</span><em>$12</em></li><li><b data-head>Sailing Boat</b><span>Half a day, four seats</span><em>$45</em></li><li><b data-head>Canoe</b><span>One hour, two seats</span><em>$15</em></li></ul>
    </div>`,
  },
  poster: {
    label: "Poster",
    words: "Lantern Night",
    html: () => `<div class="poster">${lake}<div class="poster__text"><h2 data-head data-words></h2><p>Bring a lantern and walk once around the lake.</p></div><div class="poster__foot"><b data-head>12 October</b><span>Starts at sunset</span><span>Free for everyone</span></div></div>`,
  },
  app: {
    label: "App",
    words: "Good Morning, Walker",
    html: () => `<div class="app">
      <div class="app__side"><b data-head>Trailbook</b><span class="is-on">This Week</span><span>All Trails</span><span>Saved</span><span>Settings</span></div>
      <div class="app__main"><h2 data-head data-words></h2><p>You have walked 18 of 25 km this week.</p>
        <div class="app__cards"><div class="card"><h3 data-head>Distance</h3><div class="bars">${[46, 72, 30, 88, 60, 0, 0].map((h, i) => `<span><i style="height: ${Math.max(h, 4)}%"${i === 3 ? ' class="is-best"' : ""}></i>${"MTWTFSS"[i]}</span>`).join("")}</div></div>
          <div class="card card--second"><h3 data-head>Next Trail</h3><p>Ridge Path, 7 km</p><i class="plain">Start Walking</i></div></div>
        <ul class="app__list">${[["Lake Loop", "5 km", 100], ["Pine Hill", "8 km", 100], ["Ridge Path", "7 km", 62]].map(([name, far, done]) => `<li><b>${name}</b><span>${far}</span><i class="track"><i style="width: ${done}%"></i></i></li>`).join("")}</ul>
      </div></div>`,
  },
}
