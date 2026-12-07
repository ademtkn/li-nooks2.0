import assert from "node:assert/strict";
import { test } from "node:test";
import { alternatesFor, defaultLocaleForHost, resolveLocale } from "./config";

test("domain decides the default language", () => {
  assert.equal(defaultLocaleForHost("www.li-nooks.kg"), "ky");
  assert.equal(defaultLocaleForHost("li-nooks.kg:3000"), "ky");
  assert.equal(defaultLocaleForHost("www.li-nooks.com"), "en");
  assert.equal(defaultLocaleForHost("localhost:3000"), "en");
  assert.equal(defaultLocaleForHost(null), "en");
});

test("query beats cookie, cookie beats domain, invalid values are ignored", () => {
  assert.equal(resolveLocale({ query: "ru", cookie: "ky", host: "x.com" }), "ru");
  assert.equal(resolveLocale({ cookie: "en", host: "www.li-nooks.kg" }), "en");
  assert.equal(resolveLocale({ query: "de", cookie: "xx", host: "www.li-nooks.kg" }), "ky");
});

test("canonical always points at the .com domain", () => {
  assert.equal(alternatesFor("/", "en").canonical, "https://www.li-nooks.com/");
  assert.equal(
    alternatesFor("/pricing", "ky").canonical,
    "https://www.li-nooks.com/pricing?lang=ky",
  );
  assert.equal(alternatesFor("/", "ru").languages["x-default"], "https://www.li-nooks.com/");
});
