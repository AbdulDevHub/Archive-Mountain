const GOODS = [
  { name: "Reading Lamp", price: 48, art: '<path d="M34 86h34M51 86V52" stroke="#31415f" stroke-width="5" stroke-linecap="round"/><path d="M26 54 38 20h26l12 34z" fill="#ffb938"/><path d="M50 20h14l12 34H50z" fill="#f29d1f"/>' },
  { name: "Potted Fern", price: 22, art: '<path d="M50 60C46 34 30 26 18 30c6 16 18 26 32 30zm0 0c0-28 6-40 18-46 8 20-4 38-18 46zm0 0c10-18 24-20 34-14-6 12-18 18-34 14z" fill="#2f9e6e"/><path d="M32 60h38l-5 28H37z" fill="#e7694a"/><path d="M50 60h20l-5 28H50z" fill="#cf5638"/>' },
  { name: "Tall Mug", price: 14, art: '<path d="M28 30h38v50a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z" fill="#4f7cf0"/><path d="M50 30h16v50a8 8 0 0 1-8 8h-8z" fill="#3a63cf"/><path d="M66 42c20-4 20 28 0 26" fill="none" stroke="#3a63cf" stroke-width="7"/>' },
]

const face = (isAwake) => `<path d="M-34-46c-12-14 8-24 14-8M34-46c12-14-8-24-14-8" fill="#6f86ae"/>
  <ellipse cy="-24" rx="42" ry="36" fill="#8fa5c9"/>
  ${isAwake ? '<circle cx="-16" cy="-32" r="5" fill="#1d2b45"/><circle cx="16" cy="-32" r="5" fill="#1d2b45"/><circle cx="-14.500" cy="-34" r="1.600" fill="#fff"/><circle cx="17.500" cy="-34" r="1.600" fill="#fff"/>' : '<path d="M-23-31q7 6 14 0M9-31q7 6 14 0" fill="none" stroke="#1d2b45" stroke-width="3" stroke-linecap="round"/>'}
  <ellipse cy="4" rx="52" ry="29" fill="#a9bbd9"/>
  <ellipse cx="-20" cy="-6" rx="5" ry="4" fill="#5f769f"/><ellipse cx="20" cy="-6" rx="5" ry="4" fill="#5f769f"/>
  <path d="M-22 14q22 12 44 0" fill="none" stroke="#5f769f" stroke-width="3.500" stroke-linecap="round"/>`
const ASLEEP = `<svg viewBox="-110 -90 220 160" role="img" aria-label="A hippo asleep in an empty basket">
  <g class="hippo__breath">${face(false)}</g>
  <path d="M-82 16H82L68 64H-68z" fill="#d39a5b"/><path d="M-82 16H82l-3 12H-79z" fill="#e8b477"/>
  <path d="M-44 28l5 36M-14 28l2 36M16 28l-2 36M46 28l-5 36M-76 45H76" stroke="#b37d42" stroke-width="3"/>
  <text x="58" y="-46" class="hippo__z">z</text><text x="74" y="-62" class="hippo__z">Z</text></svg>`
const CARRYING = `<svg viewBox="-110 -90 220 160" role="img" aria-label="A happy hippo carrying a parcel">
  <ellipse cy="52" rx="58" ry="34" fill="#8fa5c9"/>${face(true)}
  <path d="M-34 30h68v40h-68z" fill="#d39a5b"/><path d="M-6 30H6v40H-6z" fill="#f4603e"/>
  <circle cx="-38" cy="48" r="12" fill="#7a91b9"/><circle cx="38" cy="48" r="12" fill="#7a91b9"/></svg>`

export default function mount(stage) {
  stage.innerHTML = `<div class="mascot__shop"><h3>The Plain Shop</h3><ul>${GOODS.map(
    (good, i) => `<li><svg viewBox="0 0 100 100" aria-hidden="true">${good.art}</svg><b>${good.name}</b><span>$${good.price}</span><button type="button" data-add="${i}" aria-label="Add ${good.name} to the cart">Add</button></li>`,
  ).join("")}</ul></div><div class="mascot__cart" aria-live="polite"></div>`
  const cart = stage.querySelector(".mascot__cart")
  /** How many of each */
  let counts = [0, 0, 0]
  let hasOrdered = false
  const show = () => {
    const total = counts.reduce((sum, n, i) => sum + n * GOODS[i].price, 0)
    if (total) {
      cart.innerHTML = `<h4>Your Cart</h4><ul>${counts.map((n, i) => (n ? `<li><span>${GOODS[i].name}${n > 1 ? ` × ${n}` : ""}</span><button type="button" data-drop="${i}" aria-label="Remove ${GOODS[i].name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>` : "")).join("")}</ul><button type="button" class="mascot__order" data-order>Order For $${total}</button>`
    } else if (hasOrdered) cart.innerHTML = `${CARRYING}<h4>On Its Way</h4><p>The hippo has your parcel.</p>`
    else cart.innerHTML = `${ASLEEP}<h4>Nothing In Here Yet</h4><p>Add something and the hippo makes room.</p>`
  }
  stage.addEventListener("click", (e) => {
    const { add, drop, order } = e.target.closest("button")?.dataset ?? {}
    if (add !== undefined) counts[add]++
    else if (drop !== undefined) counts[drop] = 0
    else if (order === undefined) return
    hasOrdered = order !== undefined
    if (hasOrdered) counts = [0, 0, 0]
    show()
    if (add === undefined) stage.querySelector("[data-add]").focus({ preventScroll: true })
  })
  show()
}
