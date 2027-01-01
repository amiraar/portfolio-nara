import { describe, it, expect } from "vitest";
import { scanShop } from "@/lib/shopScanner";

function shopWith(id, html) {
  const shop = document.createElement("div");
  shop.style.backgroundColor = "#FFFDF8";
  shop.innerHTML = `<div data-spot="${id}"><div data-sample>${html}</div><button class="spot"></button></div>`;
  document.body.replaceChildren(shop);
  return shop;
}

describe("scanShop", () => {
  it.each([
    ["search", '<button><svg aria-hidden="true"></svg></button>', "button without a name"],
    ["promo", '<p style="color:#CFC5B2">Free delivery</p>', "contrast 1.6:1, needs 4.5:1"],
    ["photo", '<svg role="img"></svg>', "picture without a description"],
    ["email", '<input placeholder="Your email">', "field without a label"],
    ["link", '<a href="#" style="color:#0B0907">Delivery information</a>', "link without a destination"],
  ])("finds %s", (id, html, note) => {
    expect(scanShop(shopWith(id, html))).toEqual({ [id]: note });
  });

  // The page's own click targets sit outside [data-sample] and must not count.
  it.each([
    ["search", '<button aria-label="Search"></button>'],
    ["promo", '<p style="color:#0B0907">Free delivery</p>'],
    ["photo", '<svg role="img" aria-label="Green notebook"></svg>'],
    ["email", "<label>Email <input></label>"],
    ["link", '<a href="/delivery">Delivery information</a>'],
    ["soldout", "<p>Sold out</p><button>Add to cart</button>"], // only a person can see this
  ])("accepts %s", (id, html) => {
    expect(scanShop(shopWith(id, html))).toEqual({});
  });
});
