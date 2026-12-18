import React, { useState, useEffect, useMemo, useRef, useId } from "react";
import { Link } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { supabase } from "./supabaseClient";
import { ShoppingCart, Plus, Minus, X, Search, Layers, Cog, Gamepad2, Home, Wand2, Send, Loader2, Trash2, Sun, Moon, Truck, RotateCcw, ShieldCheck, ChevronDown, Tag, PenTool, Sparkles, Package, Mail, Star, Wrench, ArrowRight } from "lucide-react";
import { CATEGORIES, MATERIALS, TAG_LABELS, DISCOUNT_CODES, FAQS, SHOP_OPEN, SHIPPING_RATES, formatPrice, parseCartKey, colorLabel, personalizeLabel, isShopProduct, isReference } from "./shopData";
import ProductIllustration from "./ProductIllustration";
import { useProducts } from "./productStore";
import ReferenceGallery, { refKind, refPrefill, useReferences } from "./ReferenceGallery";
import { EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY, SHOP_OWNER_EMAIL, EMAILJS_ORDER_TEMPLATE_ID } from "./emailConfig";

const EMAILJS_TEMPLATE_ID = EMAILJS_ORDER_TEMPLATE_ID;

const TAX_NOTE = "Gemäß § 6 Abs. 1 Z 27 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).";

// PayPal-Zugangsdaten – auf https://developer.paypal.com kostenlos anlegen,
// eine App erstellen und hier die Client-ID eintragen.
const PAYPAL_CLIENT_ID = "BAAbt6-M-UrLXLYJs1vpSB0WndDVNMx5A2nnok-mVTllnZiRQnzAp9E7Mv1NLyb50Cd9zMQHYs28OIXpSI";

// Rund-Logo als echte Vektorgrafik (kein Foto) – Kreis mit Druckkopf-Icon und Schriftzug,
// mehrfach auf der Seite einsetzbar. `dim` steuert ob Ring-Text mitgerendert wird.
function InstagramIcon({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M16.5 3c.4 2.1 1.8 3.6 4 3.9v3.1c-1.4 0-2.7-.4-3.9-1.2v6.4c0 3.2-2.6 5.8-5.8 5.8S5 17.4 5 14.2s2.6-5.8 5.8-5.8c.3 0 .6 0 .9.1v3.2c-.3-.1-.6-.2-.9-.2-1.4 0-2.6 1.2-2.6 2.6s1.2 2.6 2.6 2.6 2.7-1.1 2.7-2.6V3h3z"
        fill={color}
      />
    </svg>
  );
}

export function Logo({ size = 44, withText = true, color = "#2B2E4A", accent = "#FF6F59", style }) {
  const uid = useId().replace(/:/g, "");
  const topArcId = `logoTop-${uid}`;
  const bottomArcId = `logoBottom-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" style={style}>
      <defs>
        <path id={topArcId} d="M 22 122 A 100 100 0 0 1 218 122" fill="none" />
        <path id={bottomArcId} d="M 26 120 A 94 94 0 0 0 214 120" fill="none" />
      </defs>
      <circle cx="120" cy="120" r="112" fill="none" stroke={color} strokeWidth="6" />
      <circle cx="120" cy="120" r="97" fill="none" stroke={color} strokeWidth="2.5" />
      {withText && (
        <>
          <text fontFamily="'Space Grotesk', sans-serif" fontSize="17" fontWeight="700" fill={color} letterSpacing="2.5">
            <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">SUCHYPRINTS</textPath>
          </text>
          <text fontFamily="'Space Grotesk', sans-serif" fontSize="14" fontWeight="700" fill={color} letterSpacing="4">
            <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">3D DRUCK</textPath>
          </text>
        </>
      )}
      <line x1="52" y1="94" x2="93" y2="94" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <line x1="147" y1="94" x2="188" y2="94" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <polygon points="120,58 139,70 139,94 120,106 101,94 101,70" fill="none" stroke={color} strokeWidth="6" strokeLinejoin="round" />
      <text x="120" y="91" fontFamily="'Space Grotesk', sans-serif" fontSize="21" fontWeight="800" fill={color} textAnchor="middle">SP</text>
      <polygon points="112,106 128,106 122,128 118,128" fill={color} />
      <line x1="120" y1="128" x2="120" y2="149" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <polygon points="88,152 152,152 168,166 72,166" fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="120" cy="149" r="5" fill={accent} />
    </svg>
  );
}

export default function Shop() {
  const loadedProducts = useProducts();
  const PRODUCTS = loadedProducts || [];
  const productsLoading = !loadedProducts;
  const [cart, setCart] = useState({});
  const [category, setCategory] = useState("alle"); // alle | deko | technik | spielzeug | personalisierbar
  const [onlyPers, setOnlyPers] = useState(false);
  const [view, setView] = useState("produkte"); // "produkte" | "ersatzteile"
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [paypalReady, setPaypalReady] = useState(false);
  const paypalRef = useRef(null);
  const searchInputRef = useRef(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountApplied, setDiscountApplied] = useState(null);
  const [discountError, setDiscountError] = useState("");
  const [openFaq, setOpenFaq] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [shippingCountry, setShippingCountry] = useState("AT");
  const [newsletterStatus, setNewsletterStatus] = useState(null);
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterHoneypot, setNewsletterHoneypot] = useState("");
  const [confirmBanner, setConfirmBanner] = useState(false);
  const [reviews, setReviews] = useState([]);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sw-cart");
      if (saved) setCart(JSON.parse(saved));
    } catch (e) {
      // kein gespeicherter Warenkorb vorhanden
    } finally {
      loaded.current = true;
    }
    try {
      const savedTheme = localStorage.getItem("sw-theme");
      if (savedTheme === "dark") setDarkMode(true);
    } catch (e) {
      // kein gespeichertes Farbschema vorhanden
    }
    emailjs.init(EMAILJS_PUBLIC_KEY);
    supabase
      .from("reviews")
      .select("customer_name, rating, text, photo_url")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (data) setReviews(data);
      });
    try {
      if (new URLSearchParams(window.location.search).get("newsletter") === "bestaetigt") {
        setNewsletterStatus("confirmed");
        setConfirmBanner(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch (e) {
      // URL nicht lesbar
    }
    const t = setTimeout(() => setHeroReady(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("sw-theme", darkMode ? "dark" : "light");
    } catch (e) {
      // Speichern fehlgeschlagen
    }
  }, [darkMode]);

  useEffect(() => {
    if (window.paypal) {
      setPaypalReady(true);
      return;
    }
    const existing = document.getElementById("paypal-sdk");
    if (existing) {
      existing.addEventListener("load", () => setPaypalReady(true));
      return;
    }
    const script = document.createElement("script");
    script.id = "paypal-sdk";
    script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=EUR`;
    script.async = true;
    script.onload = () => setPaypalReady(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem("sw-cart", JSON.stringify(cart));
    } catch (e) {
      // Speichern fehlgeschlagen, z.B. privater Modus
    }
  }, [cart]);

  const filtered = useMemo(() => {
    return PRODUCTS.filter((p) => {
      if (!isShopProduct(p)) return false;
      if (query) return p.name.toLowerCase().includes(query.toLowerCase());
      const matchCat = category === "alle" || (category === "personalisierbar" ? !!p.personalize : p.category === category);
      return matchCat && (!onlyPers || !!p.personalize);
    });
  }, [category, onlyPers, query, loadedProducts]);

  const countProdukte = PRODUCTS.filter(isShopProduct).length;
  const countUmgesetzt = useReferences().length;
  const showRef = view === "ersatzteile" && !query;
  const SUB_CATEGORIES = [
    ...CATEGORIES.filter((c) => !["individuell", "referenz"].includes(c.id)),
    { id: "personalisierbar", label: "Personalisierbar", icon: Wand2 },
  ];
  const ActiveCatIcon = (SUB_CATEGORIES.find((c) => c.id === category) || SUB_CATEGORIES[0]).icon;

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([key, qty]) => {
        const parsed = parseCartKey(key);
        return { key, ...parsed, product: PRODUCTS.find((p) => p.id === parsed.id), qty };
      })
      // Nicht mehr vorhandene oder nicht bestellbare Produkte aus alten Warenkörben ignorieren,
      // ebenso Farbprodukte ohne (vollständige) Farbwahl und personalisierte Produkte ohne Wunschtext
      .filter(({ product, colors, text }) =>
        product && product.inStock && isShopProduct(product) &&
        (!product.colorCount || colors.length === product.colorCount) &&
        (!product.personalize || text))
      .map(({ key, colors, text, font, extra, product, qty }) => ({
        ...product,
        key,
        qty,
        colorText: colors.length ? colors.map((c) => colorLabel(product, c)).join(" + ") : "",
        personalText: personalizeLabel(product, { text, font, extra }),
      }));
  }, [cart, loadedProducts]);

  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const subtotal = cartItems.reduce((s, i) => s + i.qty * i.price, 0);
  const discountedTotal = Math.round((discountApplied ? subtotal * (1 - discountApplied.percent) : subtotal) * 100) / 100;
  const shippingRate = SHIPPING_RATES[shippingCountry] || SHIPPING_RATES.AT;
  const shippingCost = cartItems.length > 0 && discountedTotal < shippingRate.freeFrom ? shippingRate.cost : 0;
  const grandTotal = Math.round((discountedTotal + shippingCost) * 100) / 100;

  const applyDiscountCode = () => {
    const code = discountCode.trim().toUpperCase();
    setDiscountError("");
    if (!code) return;
    if (DISCOUNT_CODES[code]) {
      setDiscountApplied({ code, percent: DISCOUNT_CODES[code] });
      setDiscountError("");
    } else {
      setDiscountApplied(null);
      setDiscountError("Dieser Code ist ungültig oder abgelaufen.");
    }
  };

  const subscribeNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterConsent) return;
    setNewsletterStatus("sending");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail.trim(), website: newsletterHoneypot }),
      });
      if (res.status === 400) {
        setNewsletterStatus("invalid");
        return;
      }
      if (!res.ok) throw new Error("newsletter " + res.status);
      setNewsletterStatus("success");
      setNewsletterEmail("");
      setNewsletterConsent(false);
    } catch (err) {
      setNewsletterStatus("error");
    }
  };

  const addToCart = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const changeQty = (id, delta) =>
    setCart((c) => {
      const next = Math.max(0, (c[id] || 0) + delta);
      return { ...c, [id]: next };
    });
  const removeItem = (id) => setCart((c) => { const n = { ...c }; delete n[id]; return n; });

  const finalizeOrder = async (paypalTransactionId, shippingInfo) => {
    setSendError("");
    setSending(true);
    const orderDetails = cartItems
      .map((i) => `${i.qty}x ${i.name}${i.colorText ? ` – Farbe: ${i.colorText}` : ""}${i.personalText ? ` – ${i.personalText}` : ""} (${formatPrice(i.price)} pro Stück) = ${formatPrice(i.qty * i.price)}`)
      .join("\n") +
      (discountApplied ? `\nRabatt (${discountApplied.code}): -${formatPrice(subtotal - discountedTotal)}` : "") +
      `\nVersand nach ${shippingRate.label}: ${shippingCost > 0 ? formatPrice(shippingCost) : "gratis"}` +
      (shippingInfo ? `\n\nLieferadresse:\n${shippingInfo}` : "");
    const itemsForDb = cartItems.map((i) => ({
      name: [i.name, i.colorText && `(${i.colorText})`, i.personalText && `– ${i.personalText}`].filter(Boolean).join(" "),
      qty: i.qty,
      price: i.price,
    }));
    if (shippingCost > 0) itemsForDb.push({ name: `Versand ${shippingRate.label}`, qty: 1, price: shippingCost });
    try {
      // IDs im Browser erzeugen – Besucher dürfen Bestellungen anlegen, aber (zu Recht) nicht auslesen
      const orderId = crypto.randomUUID();
      const reviewToken = crypto.randomUUID();
      const { error: dbError } = await supabase.from("orders").insert({
        id: orderId,
        review_token: reviewToken,
        customer_name: customerName,
        customer_email: customerEmail,
        items: itemsForDb,
        total: grandTotal,
        payment_status: "bezahlt",
        paypal_transaction_id: paypalTransactionId,
        shipping_address: shippingInfo || null,
      });
      if (dbError) console.error("Bestellung konnte nicht im Dashboard gespeichert werden:", dbError);

      // Bestellbestätigung an den Kunden (über Brevo, Daten werden serverseitig aus Supabase geprüft)
      if (!dbError) {
        fetch("/api/order-confirmation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, transactionId: paypalTransactionId }),
        }).catch((e) => console.error("Bestellbestätigung konnte nicht gesendet werden:", e));
      }

      const reviewLink = !dbError ? `https://suchyprints.at/bewertung/${reviewToken}` : "";

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: SHOP_OWNER_EMAIL,
          customer_name: customerName,
          customer_email: customerEmail,
          order_details: orderDetails,
          total: formatPrice(grandTotal),
          payment_info: `Bezahlt via PayPal (Transaktion ${paypalTransactionId})${discountApplied ? ` · Rabattcode ${discountApplied.code} (-${Math.round(discountApplied.percent * 100)}%)` : ""}`,
          review_link: reviewLink,
        }
      );

      setCheckoutDone(true);
      setCart({});
    } catch (err) {
      const details = (err && (err.text || err.message)) || JSON.stringify(err);
      setSendError(`Zahlung erfolgt, aber Bestellung konnte nicht übermittelt werden. Fehlerdetails: ${details}`);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!paypalReady || !paypalRef.current || !window.paypal) return;
    if (!customerName.trim() || !customerEmail.trim() || cartItems.length === 0 || checkoutDone) return;
    paypalRef.current.innerHTML = "";
    window.paypal
      .Buttons({
        style: { layout: "vertical", color: "black", shape: "pill", label: "paypal", height: 45 },
        createOrder: (data, actions) =>
          actions.order.create({
            purchase_units: [
              {
                description: "SuchyPrints Bestellung",
                amount: {
                  value: grandTotal.toFixed(2),
                  currency_code: "EUR",
                  breakdown: {
                    item_total: { value: discountedTotal.toFixed(2), currency_code: "EUR" },
                    shipping: { value: shippingCost.toFixed(2), currency_code: "EUR" },
                  },
                },
              },
            ],
          }),
        onShippingAddressChange: (data, actions) => {
          if (data?.shippingAddress?.countryCode !== shippingCountry) {
            setSendError(`Die Lieferadresse muss in ${shippingRate.label} liegen. Bitte im Warenkorb das richtige Lieferland wählen.`);
            return actions.reject(data?.errors?.COUNTRY_ERROR);
          }
          setSendError("");
          return undefined;
        },
        onApprove: async (data, actions) => {
          const details = await actions.order.capture();
          const ship = details?.purchase_units?.[0]?.shipping;
          const a = ship?.address;
          const shippingInfo = a
            ? [ship?.name?.full_name, a.address_line_1, a.address_line_2, `${a.postal_code || ""} ${a.admin_area_2 || ""}`.trim(), a.country_code].filter(Boolean).join("\n")
            : "";
          await finalizeOrder(details.id, shippingInfo);
        },
        onError: () => setSendError("PayPal-Zahlung fehlgeschlagen. Bitte erneut versuchen."),
      })
      .render(paypalRef.current);
  }, [paypalReady, customerName, customerEmail, grandTotal, shippingCountry, cartItems.length, checkoutDone]);

  return (
    <div className={`sw-app ${darkMode ? "dark" : ""}`} style={{ fontFamily: "var(--font-body)", color: "var(--ink)", background: "var(--bg)", minHeight: "100%" }}>
      <style>{`
        :root {
          --bg: #F7F4EF;
          --surface: #FFFFFF;
          --ink: #2B2E4A;
          --muted: #7A7A82;
          --accent: #A85A32;
          --accent-dark: #82431F;
          --accent-soft: #C97A4E;
          --accent-ink: #7A2E00;
          --accent2: #2F6FED;
          --line: #E4DFD6;
          --font-display: 'Space Grotesk', sans-serif;
          --font-body: 'Inter', sans-serif;
          --font-mono: 'JetBrains Mono', monospace;
        }
        .sw-root * { box-sizing: border-box; }
        .sw-app.dark {
          --bg: #1C1815;
          --surface: #262019;
          --ink: #F2EBE3;
          --muted: #A79C90;
          --line: #3A322A;
        }
        .sw-app.dark .sw-card,
        .sw-app.dark .sw-drawer,
        .sw-app.dark header {
          background: var(--surface);
        }
        .sw-app.dark .sw-search-wrap,
        .sw-app.dark .sw-qty-btn {
          background: var(--surface);
          color: var(--ink);
        }
        .sw-theme-toggle {
          border: 1px solid var(--line);
          background: var(--surface);
          border-radius: 999px;
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: var(--ink);
          flex-shrink: 0;
        }
        html { scroll-behavior: smooth; }
        .sw-pill-btn {
          display: inline-flex;
          align-items: center;
          background: #fff;
          color: var(--accent-dark);
          font-family: var(--font-body);
          font-weight: 600;
          font-size: 14.5px;
          padding: 12px 24px;
          border-radius: 999px;
          text-decoration: none;
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        .sw-pill-btn:hover { transform: translateY(-1px); }
        .sw-layer-bg {
          background-image: repeating-linear-gradient(to bottom, transparent 0px, transparent 5px, var(--line) 5px, var(--line) 6px);
        }
        .sw-hero-reveal {
          clip-path: inset(100% 0 0 0);
          transition: clip-path 1.1s cubic-bezier(.16,1,.3,1);
        }
        .sw-hero-reveal.ready { clip-path: inset(0 0 0 0); }
        .sw-et-banner { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; text-decoration: none; color: #F2EFE8; background: #2B2E4A; border-radius: 18px; padding: 22px 24px; transition: transform .15s; }
        .sw-et-banner:hover { transform: translateY(-1px); }
        .sw-et-banner:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
        .sw-et-icon { width: 48px; height: 48px; border-radius: 14px; background: rgba(255,255,255,0.1); color: #F2B394; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .sw-et-title { display: block; font-family: var(--font-display); font-weight: 700; font-size: 20px; }
        .sw-et-sub { display: block; color: #C9C7D4; font-size: 13.5px; line-height: 1.45; margin-top: 3px; }
        .sw-et-go { display: inline-flex; align-items: center; gap: 6px; background: linear-gradient(135deg, var(--accent-soft), var(--accent-dark)); color: #fff; border-radius: 999px; padding: 11px 18px; font-weight: 600; font-size: 14px; white-space: nowrap; }
        .sw-mode-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: -36px;
          position: relative;
          z-index: 2;
        }
        .sw-mode-card {
          display: flex;
          align-items: center;
          gap: 14px;
          text-align: left;
          padding: 18px 20px;
          border-radius: 16px;
          border: 2px solid var(--line);
          background: var(--surface);
          color: var(--ink);
          cursor: pointer;
          font: inherit;
          box-shadow: 0 6px 20px rgba(0,0,0,0.08);
          transition: border-color .15s, transform .15s;
        }
        .sw-mode-grid:has(> :nth-child(3)) { grid-template-columns: 1fr 1fr 1fr; }
        .sw-mode-card:hover { border-color: var(--accent-soft); transform: translateY(-1px); }
        .sw-mode-card.active { border-color: var(--accent); }
        .sw-mode-icon {
          width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          background: var(--bg); color: var(--accent);
        }
        .sw-mode-card.active .sw-mode-icon {
          background: linear-gradient(135deg, var(--accent-soft), var(--accent));
          color: #fff;
        }
        .sw-mode-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
        .sw-mode-title { font-family: var(--font-display); font-weight: 700; font-size: 17px; }
        .sw-mode-sub { color: var(--muted); font-size: 12.5px; line-height: 1.35; }
        @media (max-width: 600px) {
          .sw-mode-grid { gap: 10px; margin-top: -28px; }
          .sw-mode-card { flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px; }
          .sw-mode-icon { width: 38px; height: 38px; }
          .sw-mode-title { font-size: 15px; }
          .sw-mode-sub { font-size: 11.5px; }
          .sw-mode-grid:has(> :nth-child(3)) { grid-template-columns: 1fr 1fr; }
          .sw-mode-grid > .sw-mode-card:nth-child(3) { grid-column: 1 / -1; flex-direction: row; align-items: center; }
        }
        .sw-launch-bar {
          background: linear-gradient(90deg, var(--accent-dark), var(--accent));
          color: #fff;
          font-size: 13px;
          padding: 9px 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px 14px;
          text-align: center;
        }
        .sw-launch-text { display: inline-flex; align-items: center; gap: 7px; }
        .sw-launch-link {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #fff;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .sw-launch-link:hover { opacity: 0.85; }
        .sw-launch-short { display: none; }
        @media (max-width: 600px) {
          .sw-launch-bar { font-size: 12px; padding: 8px 12px; gap: 4px 14px; }
          .sw-launch-icon, .sw-launch-long { display: none; }
          .sw-launch-short { display: inline; }
        }
        .sw-cat-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          column-gap: 16px;
          row-gap: 10px;
          gap: 12px;
          margin-top: 20px;
        }
        .sw-select {
          position: relative;
          display: flex;
          align-items: center;
          min-width: 240px;
        }
        .sw-select select {
          appearance: none;
          -webkit-appearance: none;
          width: 100%;
          font: inherit;
          font-size: 14px;
          font-weight: 600;
          color: var(--ink);
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: 12px;
          padding: 11px 42px 11px 48px;
          cursor: pointer;
          transition: border-color .15s, box-shadow .15s;
        }
        .sw-select select:hover { border-color: var(--accent-soft); }
        .sw-select select:focus-visible {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(168, 90, 50, 0.18);
        }
        .sw-select-icon {
          position: absolute;
          left: 9px;
          width: 28px; height: 28px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          background: rgba(168, 90, 50, 0.12);
          color: var(--accent);
          pointer-events: none;
        }
        .sw-select-chevron {
          position: absolute;
          right: 14px;
          color: var(--muted);
          pointer-events: none;
        }
        .sw-app.dark .sw-select select { color-scheme: dark; }
        .sw-cat-count { color: var(--muted); font-size: 13px; white-space: nowrap; }
        .sw-pers-filter { display: inline-flex; align-items: center; gap: 7px; font-size: 13.5px; color: var(--ink); cursor: pointer; user-select: none; white-space: nowrap; }
        .sw-pers-filter input { width: 16px; height: 16px; accent-color: var(--accent); cursor: pointer; margin: 0; }
        .sw-pers-filter:has(input:disabled) { opacity: 0.6; cursor: default; }
        @media (max-width: 600px) {
          .sw-select { flex: 1; min-width: 0; }
        }
        .sw-card {
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: 14px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
        }
        .sw-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 14px 28px rgba(0,0,0,0.1);
          border-color: var(--accent-soft);
        }
        .sw-card.featured {
          grid-column: span 2;
        }
        .sw-card.featured .sw-swatch { height: 200px; }
        .sw-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
        .sw-swatch {
          height: 108px;
          position: relative;
          overflow: hidden;
        }
        .sw-swatch-fill {
          position: absolute;
          inset: 0;
          transition: transform 0.35s ease;
        }
        .sw-card:hover .sw-swatch-fill {
          transform: scale(1.08);
        }
        .sw-tag-ribbon {
          position: absolute;
          top: 10px;
          left: 10px;
          font-family: var(--font-body);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.03em;
          padding: 5px 10px;
          border-radius: 999px;
          z-index: 2;
          box-shadow: 0 3px 8px rgba(0,0,0,0.18);
        }
        .sw-add-btn {
          border: 1px solid var(--accent);
          background: var(--accent);
          color: #fff;
          font-family: var(--font-body);
          font-weight: 500;
          font-size: 13.5px;
          padding: 8px 12px;
          border-radius: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .sw-add-btn:hover { background: var(--accent-dark); border-color: var(--accent-dark); }
        .sw-drawer {
          position: fixed;
          top: 0; right: 0; bottom: 0;
          width: 380px;
          max-width: 92vw;
          background: var(--surface);
          box-shadow: -8px 0 30px rgba(0,0,0,0.12);
          transform: translateX(100%);
          transition: transform 0.35s cubic-bezier(.16,1,.3,1);
          z-index: 50;
          display: flex;
          flex-direction: column;
        }
        .sw-drawer.open { transform: translateX(0); }
        .sw-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.25);
          opacity: 0; pointer-events: none; transition: opacity 0.3s ease;
          z-index: 40;
        }
        .sw-overlay.open { opacity: 1; pointer-events: auto; }
        .sw-qty-btn {
          width: 26px; height: 26px; border-radius: 6px;
          border: 1px solid var(--line); background: #fff;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: var(--ink);
        }
        .sw-search-wrap {
          width: 42px;
          height: 42px;
          border-radius: 999px;
          border: 1px solid var(--line);
          background: var(--surface);
          display: flex;
          align-items: center;
          overflow: hidden;
          transition: width 0.28s cubic-bezier(.16,1,.3,1), border-color 0.2s ease;
          flex-shrink: 0;
        }
        .sw-search-wrap:hover,
        .sw-search-wrap:focus-within,
        .sw-search-wrap.has-value {
          width: 220px;
          border-color: var(--accent);
        }
        .sw-search-icon {
          position: absolute;
          left: 13px;
          pointer-events: none;
        }
        .sw-search {
          border: none;
          background: transparent;
          padding: 0 14px 0 38px;
          font-family: var(--font-body);
          font-size: 13.5px;
          width: 100%;
          height: 100%;
          outline: none;
          min-width: 0;
        }
        .sw-search:focus { border-color: var(--ink); }
        .sw-spin { animation: sw-spin-anim 0.8s linear infinite; }
        @keyframes sw-spin-anim { to { transform: rotate(360deg); } }
      `}</style>

      {confirmBanner && (
        <div role="status" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(27,29,33,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setConfirmBanner(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--surface, #fff)", color: "var(--ink)", borderRadius: 20, padding: "32px 28px", maxWidth: 420, width: "100%", textAlign: "center", boxShadow: "0 20px 50px rgba(0,0,0,0.25)", fontFamily: "var(--font-body)" }}>
            <div style={{ width: 60, height: 60, borderRadius: 999, background: "rgba(15,110,86,0.12)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28, color: "#0F6E56" }}>✓</div>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, margin: "0 0 10px" }}>Danke, du bist dabei!</p>
            <p style={{ color: "var(--muted)", fontSize: 14.5, lineHeight: 1.6, margin: "0 0 22px" }}>
              Deine E-Mail-Adresse ist bestätigt. Wir sagen dir Bescheid, sobald es losgeht – und schicken dir ab und zu Neuigkeiten von SuchyPrints.
            </p>
            <button onClick={() => setConfirmBanner(false)} style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: 999, padding: "12px 28px", fontSize: 14.5, fontWeight: 600, cursor: "pointer" }}>
              Zum Shop
            </button>
          </div>
        </div>
      )}
      <div className={`sw-root ${darkMode ? "dark" : ""}`}>
        {/* Hinweis vor dem Shop-Start – wird über SHOP_OPEN in shopData.js gesteuert */}
        {!SHOP_OPEN && (
          <div className="sw-launch-bar">
            <span className="sw-launch-text">
              <Sparkles size={14} className="sw-launch-icon" />
              <span className="sw-launch-long">Der Shop startet bald – Bestellungen sind noch nicht möglich.</span>
              <span className="sw-launch-short">Shop startet bald – noch keine Bestellungen möglich.</span>
            </span>
            <a
              href="https://www.instagram.com/suchy_prints"
              target="_blank"
              rel="noopener noreferrer"
              className="sw-launch-link"
            >
              <InstagramIcon size={13} /> Folge uns für den Start
            </a>
          </div>
        )}

        {/* Header */}
        <header style={{ position: "sticky", top: 0, zIndex: 30, background: "var(--surface)", borderBottom: "1px solid var(--line)" }}>
          <div style={{ maxWidth: 1080, margin: "0 auto", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Logo size={46} withText={false} color={darkMode ? "#F2EBE3" : "#2B2E4A"} />
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, letterSpacing: "-0.02em" }}>
                SuchyPrints
              </span>
            </div>

            <div style={{ position: "relative", display: "none" }} />

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                className={`sw-search-wrap ${query ? "has-value" : ""}`}
                style={{ position: "relative" }}
                onClick={() => searchInputRef.current && searchInputRef.current.focus()}
              >
                <Search size={15} color="var(--muted)" className="sw-search-icon" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  ref={searchInputRef}
                  className="sw-search"
                  placeholder="Produkt suchen…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button
                onClick={() => setDarkMode((d) => !d)}
                style={{ border: "1px solid var(--line)", background: "var(--surface)", borderRadius: 10, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}
                aria-label={darkMode ? "Helles Design" : "Dunkles Design"}
              >
                {darkMode ? <Sun size={17} color="var(--ink)" /> : <Moon size={17} color="var(--ink)" />}
              </button>
              <button
                onClick={() => setCartOpen(true)}
                style={{ position: "relative", border: "1px solid var(--line)", background: "var(--surface)", borderRadius: 10, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                aria-label="Warenkorb öffnen"
              >
                <ShoppingCart size={18} color="var(--ink)" />
                {cartCount > 0 && (
                  <span style={{ position: "absolute", top: -6, right: -6, background: "var(--accent)", color: "#fff", fontSize: 11, fontWeight: 600, borderRadius: 999, minWidth: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px", fontFamily: "var(--font-mono)" }}>
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section style={{ background: "linear-gradient(135deg, var(--accent-soft), var(--accent) 55%, var(--accent-dark))", position: "relative", overflow: "hidden" }}>
          <Logo
            size={420}
            withText={false}
            color="#ffffff"
            accent="#ffffff"
            style={{ position: "absolute", top: -110, right: -90, opacity: 0.12, transform: "rotate(-8deg)", pointerEvents: "none" }}
          />
          <div style={{ maxWidth: 1080, margin: "0 auto", padding: "72px 24px 88px", position: "relative" }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "rgba(255,255,255,0.8)", letterSpacing: "0.04em", marginBottom: 14 }}>
              FDM · PLA · PETG · TPU
            </p>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "clamp(34px, 5.5vw, 54px)", lineHeight: 1.05, letterSpacing: "-0.02em", margin: 0, maxWidth: 640, color: "#fff" }}>
              Schicht für Schicht zu deinem Objekt
            </h1>
            <p style={{ color: "rgba(255,255,255,0.88)", fontSize: 15.5, maxWidth: 480, marginTop: 16, lineHeight: 1.6 }}>
              Handgefertigte 3D-Drucke aus dem Werkstattregal – von Deko über Ersatzteile bis zu deinem eigenen Entwurf.
            </p>
          </div>
        </section>

        {/* Bereichsauswahl: Produkte / Nach deiner Idee */}
        <section id="produkte" style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 8px", scrollMarginTop: 80 }}>
          <div className="sw-mode-grid">
            <button
              className={`sw-mode-card ${!showRef && !query ? "active" : ""}`}
              onClick={() => { setQuery(""); setView("produkte"); }}
            >
              <span className="sw-mode-icon"><Package size={20} /></span>
              <span className="sw-mode-text">
                <span className="sw-mode-title">Produkte</span>
                <span className="sw-mode-sub">Direkt bestellen – vieles auch mit deinem Namen · {countProdukte} Artikel</span>
              </span>
            </button>
            <button
              className={`sw-mode-card ${showRef ? "active" : ""}`}
              onClick={() => { setQuery(""); setView("ersatzteile"); }}
            >
              <span className="sw-mode-icon"><Wrench size={20} /></span>
              <span className="sw-mode-text">
                <span className="sw-mode-title">Ersatzteile</span>
                <span className="sw-mode-sub">Schon gedruckte Teile für Kunden{countUmgesetzt > 0 ? ` · ${countUmgesetzt} Projekte` : ""}</span>
              </span>
            </button>
            <Link to="/anfrage" className="sw-mode-card" style={{ textDecoration: "none", color: "inherit" }}>
              <span className="sw-mode-icon"><Wand2 size={20} /></span>
              <span className="sw-mode-text">
                <span className="sw-mode-title">Nach deiner Idee</span>
                <span className="sw-mode-sub">Ersatzteil, eigenes Modell oder Sonderwunsch – auf Anfrage</span>
              </span>
            </Link>
          </div>

          {/* Kategorie + Filter */}
          {!query && !showRef && (
            <div className="sw-cat-bar">
              <div className="sw-select">
                <span className="sw-select-icon">
                  <ActiveCatIcon size={15} />
                </span>
                <select
                  aria-label="Kategorie wählen"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {SUB_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id === "alle" ? "Alle Kategorien" : c.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="sw-select-chevron" />
              </div>
              <label className="sw-pers-filter">
                <input
                  type="checkbox"
                  checked={onlyPers || category === "personalisierbar"}
                  disabled={category === "personalisierbar"}
                  onChange={(e) => setOnlyPers(e.target.checked)}
                />
                Nur personalisierbare
              </label>
              <span className="sw-cat-count">
                {filtered.length} Artikel
              </span>
            </div>
          )}

          {query && (
            <p style={{ color: "var(--muted)", fontSize: 13.5, margin: "16px 0 0" }}>
              Suchergebnisse für „{query}“
            </p>
          )}
        </section>

        {showRef && (
          <section style={{ maxWidth: 1080, margin: "0 auto", padding: "20px 24px 80px" }}>
            <div style={{ background: "#fff", color: "#2B2E4A", borderRadius: 16, padding: "22px 20px 6px", marginBottom: 16 }}>
              {countUmgesetzt > 0 ? (
                <ReferenceGallery />
              ) : (
                <p style={{ color: "#7A7A82", fontSize: 14, margin: "0 0 16px" }}>Hier erscheinen bald die ersten Ersatzteile, die wir schon gedruckt haben.</p>
              )}
            </div>
            <div style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14, padding: "20px 22px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <p style={{ fontWeight: 600, margin: 0, fontFamily: "var(--font-display)" }}>Dein Ersatzteil ist nicht dabei?</p>
                <p style={{ color: "var(--muted)", fontSize: 13.5, margin: "4px 0 0" }}>Schick uns ein Foto und die Maße – wir bauen es dir nach.</p>
              </div>
              <Link to="/anfrage" className="sw-add-btn" style={{ background: "var(--accent)", borderColor: "var(--accent)", textDecoration: "none" }}>
                <Send size={14} /> Anfrage stellen
              </Link>
            </div>
          </section>
        )}

        {/* Produktgrid */}
        {!showRef && (
        <section style={{ maxWidth: 1080, margin: "0 auto", padding: "20px 24px 80px" }}>
          {productsLoading ? (
            <p style={{ color: "var(--muted)", textAlign: "center", padding: "40px 0" }}>Produkte werden geladen …</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "var(--muted)", textAlign: "center", padding: "40px 0" }}>Keine Produkte gefunden.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
              {filtered.map((p) => {
                const isFeatured = p.tag === "aktion";
                const discountPct = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
                return (
                  <div key={p.id} className={`sw-card ${isFeatured ? "featured" : ""}`}>
                    <Link to={`/produkt/${p.id}`} style={{ textDecoration: "none", color: "inherit", display: "flex", flexDirection: "column", flex: 1 }}>
                      <div className="sw-swatch">
                        <div className="sw-swatch-fill" style={{ background: p.images?.length ? "#F7F4EF" : p.hue, opacity: p.inStock || p.comingSoon ? 1 : 0.45 }}>
                          {p.images?.length ? (
                            <img src={p.images[0]} alt={p.name} loading="lazy" className="sw-photo" />
                          ) : (
                            <>
                              <div className="sw-layer-bg" style={{ position: "absolute", inset: 0, opacity: 0.18 }} />
                              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <ProductIllustration id={p.id} size={isFeatured ? 130 : 84} color="rgba(255,255,255,0.92)" />
                              </div>
                            </>
                          )}
                        </div>
                        {p.tag && p.inStock && (
                          <span
                            className="sw-tag-ribbon"
                            style={{
                              background: TAG_LABELS[p.tag].bg,
                              color: TAG_LABELS[p.tag].color,
                              border: p.tag === "beliebt" ? "1px solid var(--line)" : "none",
                            }}
                          >
                            {p.tag === "aktion" ? `-${discountPct}%` : TAG_LABELS[p.tag].label}
                          </span>
                        )}
                        {!p.inStock && (
                          <span className="sw-tag-ribbon" style={{ background: "var(--muted)", color: "#fff" }}>
                            {p.comingSoon ? "Bald verfügbar" : "Ausverkauft"}
                          </span>
                        )}
                      </div>
                      <div style={{ padding: "10px 10px 0", display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 500, color: MATERIALS[p.material].color, fontFamily: "var(--font-mono)", letterSpacing: "0.03em" }}>
                          {MATERIALS[p.material].label}
                        </span>
                        <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: isFeatured ? 18 : 15, margin: 0, lineHeight: 1.3 }}>
                          {p.name}
                        </p>
                      </div>
                    </Link>
                    <div style={{ padding: "6px 10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                      <span style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                        {p.originalPrice && (
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--muted)", textDecoration: "line-through" }}>
                            {formatPrice(p.originalPrice)}
                          </span>
                        )}
                        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 15, color: p.originalPrice ? "var(--accent-dark)" : "var(--ink)" }}>
                          {formatPrice(p.price)}
                        </span>
                      </span>
                      {p.inStock && (p.colors || p.personalize) ? (
                        <Link to={`/produkt/${p.id}`} className="sw-add-btn" style={{ textDecoration: "none" }}>
                          {p.personalize ? "Gestalten" : "Farbe wählen"}
                        </Link>
                      ) : p.inStock ? (
                        <button className="sw-add-btn" onClick={() => addToCart(p.id)}>
                          <Plus size={13} /> Warenkorb
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 500 }}>{p.comingSoon ? "Bald verfügbar" : "Ausverkauft"}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        )}

        {/* Ersatzteil-Service */}
        {!query && (
          <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 40px" }}>
            <Link to="/ersatzteil" className="sw-et-banner">
              <span className="sw-et-icon"><Wrench size={22} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="sw-et-title">Kaputt? Wir drucken's nach.</span>
                <span className="sw-et-sub">Knopf abgebrochen, Deckel verloren, Clip gerissen – Foto schicken, wir konstruieren das Ersatzteil nach.</span>
              </span>
              <span className="sw-et-go">Ersatzteil-Service <ArrowRight size={15} /></span>
            </Link>
          </section>
        )}

        {/* Kundenprojekte – „Nach deiner Idee“ */}
        {(() => {
          const refs = PRODUCTS.filter((p) => isReference(p) && p.images?.length).slice(0, 4);
          if (!refs.length || query) return null;
          return (
            <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 48px" }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <div>
                  <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, margin: 0 }}>Nach deiner Idee – schon umgesetzt</p>
                  <p style={{ color: "var(--muted)", fontSize: 13.5, margin: "4px 0 0" }}>Ersatzteile, Logos und Sonderwünsche, die wir für Kunden gedruckt haben.</p>
                </div>
                <Link to="/anfrage" style={{ color: "var(--accent)", fontWeight: 600, fontSize: 14, textDecoration: "none" }}>Eigene Idee anfragen →</Link>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
                {refs.map((p) => (
                  <Link key={p.id} to="/anfrage" state={{ kind: refKind(p), prefill: refPrefill(p) }} className="sw-card" style={{ textDecoration: "none", color: "inherit" }}>
                    <div style={{ aspectRatio: "1 / 1", overflow: "hidden", background: "#F7F4EF" }}>
                      <img src={p.images[0]} alt={p.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    </div>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, margin: 0, padding: "10px 10px 12px", lineHeight: 1.3 }}>{p.name}</p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Versand-Infos */}
        <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 48px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, border: "1px solid var(--line)", borderRadius: 14, padding: "22px 24px", background: "var(--surface)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 999, background: "rgba(168, 90, 50, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Truck size={16} color="var(--accent)" />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: 13.5, margin: 0 }}>2–4 Werktage</p>
                <p style={{ color: "var(--muted)", fontSize: 12, margin: "2px 0 0" }}>Versand nach Österreich &amp; Deutschland</p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 999, background: "rgba(168, 90, 50, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Tag size={16} color="var(--accent)" />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: 13.5, margin: 0 }}>Ab 4,90 € Versand</p>
                <p style={{ color: "var(--muted)", fontSize: 12, margin: "2px 0 0" }}>AT gratis ab 50 € · DE ab 80 €</p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 999, background: "rgba(168, 90, 50, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <ShieldCheck size={16} color="var(--accent)" />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: 13.5, margin: 0 }}>Sichere Zahlung</p>
                <p style={{ color: "var(--muted)", fontSize: 12, margin: "2px 0 0" }}>Abwicklung über PayPal</p>
              </div>
            </div>
          </div>
        </section>

        {/* Making-of / Prozess */}
        <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 56px" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, marginBottom: 24, textAlign: "center" }}>
            Vom Entwurf zum fertigen Objekt
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20 }}>
            {[
              { icon: PenTool, title: "Design", text: "Jedes Objekt wird digital entworfen oder nach deinen Wünschen angepasst." },
              { icon: Layers, title: "Druck", text: "Schicht für Schicht entsteht dein Objekt auf unseren FDM-Druckern." },
              { icon: Sparkles, title: "Veredelung", text: "Stützstrukturen entfernen, Kanten glätten, auf Qualität prüfen." },
              { icon: Package, title: "Versand", text: "Sorgfältig verpackt geht's zu dir nach Hause." },
            ].map((step, idx) => (
              <div key={idx} style={{ textAlign: "center", padding: "20px 16px" }}>
                <div style={{ width: 52, height: 52, borderRadius: 999, background: "rgba(168, 90, 50, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                  <step.icon size={22} color="var(--accent)" />
                </div>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 15, margin: "0 0 6px" }}>{step.title}</p>
                <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, margin: 0 }}>{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Kundenstimmen – wird automatisch angezeigt, sobald echte Bewertungen vorhanden sind */}
        {reviews.length > 0 && (
        <section style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 56px" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, marginBottom: 24, textAlign: "center" }}>
            Was Kund*innen sagen
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            {reviews.length > 0
              ? reviews.map((r, i) => (
                  <div key={i} style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14, padding: 20 }}>
                    {r.photo_url && (
                      <img src={r.photo_url} alt={`Foto von ${r.customer_name || "einer Kundin / einem Kunden"}`} loading="lazy"
                        style={{ width: "calc(100% + 40px)", margin: "-20px -20px 14px", aspectRatio: "4 / 3", objectFit: "cover", display: "block", borderRadius: "14px 14px 0 0" }} />
                    )}
                    <div style={{ display: "flex", gap: 2, marginBottom: 10 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={14} fill={n <= r.rating ? "var(--accent)" : "none"} color="var(--accent)" />
                      ))}
                    </div>
                    {r.text && (
                      <p style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.6, margin: "0 0 12px", fontStyle: "italic" }}>
                        „{r.text}"
                      </p>
                    )}
                    <p style={{ fontSize: 12.5, fontWeight: 600, margin: 0 }}>– {r.customer_name || "Verifizierter Kauf"}</p>
                  </div>
                ))
              : null}
          </div>
        </section>
        )}

        {/* FAQ */}
        <section style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px 56px" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, marginBottom: 20, textAlign: "center" }}>
            Häufige Fragen
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)", overflow: "hidden" }}>
                  <button
                    onClick={() => setOpenFaq(open ? null : idx)}
                    style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 14.5, fontWeight: 500, color: "var(--ink)" }}
                  >
                    {faq.q}
                    <ChevronDown size={16} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s ease", flexShrink: 0, color: "var(--muted)" }} />
                  </button>
                  {open && (
                    <p style={{ padding: "0 18px 16px", margin: 0, color: "var(--muted)", fontSize: 13.5, lineHeight: 1.6 }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Newsletter */}
        <section id="newsletter" style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 56px" }}>
          <div style={{ background: "linear-gradient(135deg, var(--accent-soft), var(--accent-dark))", borderRadius: 18, padding: "36px 28px", textAlign: "center" }}>
            <Mail size={26} color="#fff" style={{ marginBottom: 12 }} />
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, color: "#fff", margin: "0 0 6px" }}>
              {SHOP_OPEN ? "Nichts verpassen" : "Sei dabei, wenn der Shop öffnet"}
            </p>
            <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 13.5, margin: "0 0 20px" }}>
              {SHOP_OPEN
                ? "Neue Produkte und Aktionen direkt per Mail – kein Spam, versprochen."
                : "Trag dich ein und erfahre als Erste:r, wenn es losgeht – plus neue Produkte und Aktionen. Kein Spam, versprochen."}
            </p>
            {newsletterStatus === "confirmed" ? (
              <p style={{ color: "#fff", fontWeight: 500, fontSize: 14 }}>✓ Anmeldung bestätigt – schön, dass du dabei bist!</p>
            ) : newsletterStatus === "success" ? (
              <p style={{ color: "#fff", fontWeight: 500, fontSize: 14, maxWidth: 420, margin: "0 auto", lineHeight: 1.5 }}>
                ✓ Fast geschafft! Wir haben dir eine E-Mail geschickt – bitte klick dort auf den Bestätigungslink.
              </p>
            ) : (
              <form onSubmit={subscribeNewsletter} style={{ maxWidth: 420, margin: "0 auto" }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                  <input
                    type="email"
                    required
                    aria-label="E-Mail-Adresse"
                    placeholder="Deine E-Mail-Adresse"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    style={{ flex: 1, minWidth: 200, border: "none", borderRadius: 999, padding: "11px 16px", fontSize: 13.5, fontFamily: "var(--font-body)", outline: "none" }}
                  />
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={newsletterHoneypot}
                    onChange={(e) => setNewsletterHoneypot(e.target.value)}
                    style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
                  />
                  <button
                    type="submit"
                    disabled={newsletterStatus === "sending" || !newsletterConsent}
                    style={{ background: "#fff", color: "var(--accent-dark)", border: "none", borderRadius: 999, padding: "11px 22px", fontWeight: 600, fontSize: 13.5, cursor: newsletterConsent ? "pointer" : "not-allowed", opacity: newsletterConsent ? 1 : 0.7 }}
                  >
                    {newsletterStatus === "sending" ? <Loader2 size={15} className="sw-spin" /> : "Anmelden"}
                  </button>
                </div>
                <label style={{ display: "flex", gap: 8, alignItems: "flex-start", textAlign: "left", marginTop: 14, color: "rgba(255,255,255,0.9)", fontSize: 12, lineHeight: 1.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    required
                    checked={newsletterConsent}
                    onChange={(e) => setNewsletterConsent(e.target.checked)}
                    style={{ marginTop: 2, accentColor: "#fff", flexShrink: 0 }}
                  />
                  <span>
                    Ja, ich möchte den SuchyPrints-Newsletter per E-Mail erhalten. Abmeldung jederzeit über den Link in jeder Mail. Mehr in der{" "}
                    <Link to="/datenschutz" style={{ color: "#fff", textDecoration: "underline" }}>Datenschutzerklärung</Link>.
                  </span>
                </label>
              </form>
            )}
            {newsletterStatus === "invalid" && (
              <p style={{ color: "#fff", fontSize: 12.5, marginTop: 10 }}>Bitte prüf deine E-Mail-Adresse.</p>
            )}
            {newsletterStatus === "error" && (
              <p style={{ color: "#fff", fontSize: 12.5, marginTop: 10 }}>Da ist etwas schiefgelaufen. Bitte später erneut versuchen.</p>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer style={{ borderTop: "1px solid var(--line)", marginTop: 24 }}>
          <div style={{ maxWidth: 1080, margin: "0 auto", padding: "36px 24px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Logo size={64} color={darkMode ? "#F2EBE3" : "#2B2E4A"} />
              <div>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, margin: 0 }}>SuchyPrints</p>
                <p style={{ color: "var(--muted)", fontSize: 13, margin: "4px 0 0" }}>
                  Handgefertigte 3D-Drucke
                </p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <a
                href="https://www.instagram.com/suchy_prints"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                style={{ width: 36, height: 36, borderRadius: 999, border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink)" }}
              >
                <InstagramIcon size={16} />
              </a>
              <a
                href="https://www.tiktok.com/@suchyprints"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                style={{ width: 36, height: 36, borderRadius: 999, border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink)" }}
              >
                <TikTokIcon size={15} />
              </a>
            </div>
          </div>
          <div style={{ maxWidth: 1080, margin: "0 auto", padding: "16px 24px 32px", borderTop: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <p style={{ color: "var(--muted)", fontSize: 12, margin: 0 }}>
              © {new Date().getFullYear()} SuchyPrints · Alle Preise ohne USt. (Kleinunternehmer gem. § 6 Abs. 1 Z 27 UStG), zzgl. Versand
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
              <Link to="/impressum" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>Impressum</Link>
              <Link to="/datenschutz" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>Datenschutz</Link>
              <Link to="/agb" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>AGB</Link>
              <Link to="/widerruf" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>Widerruf</Link>
              <Link to="/ersatzteil" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>Ersatzteil-Service</Link>
              <Link to="/kontakt" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>Kontakt</Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Warenkorb-Overlay + Drawer */}
      <div className={`sw-overlay ${cartOpen ? "open" : ""}`} onClick={() => setCartOpen(false)} />
      <div className={`sw-drawer ${cartOpen ? "open" : ""}`}>
        <div style={{ height: 4, background: "linear-gradient(90deg, var(--accent-soft), var(--accent), var(--accent-dark))", flexShrink: 0 }} />
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Logo size={26} withText={false} color={darkMode ? "#F2EBE3" : "#2B2E4A"} />
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 17 }}>Warenkorb</span>
          </div>
          <button onClick={() => setCartOpen(false)} style={{ border: "none", background: "none", cursor: "pointer", padding: 4 }} aria-label="Schließen">
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px" }}>
          {cartItems.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10, marginTop: 48 }}>
              <div style={{ width: 56, height: 56, borderRadius: 999, background: "rgba(168, 90, 50, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ShoppingCart size={22} color="var(--accent)" />
              </div>
              <p style={{ color: "var(--ink)", fontSize: 14.5, fontWeight: 500, margin: 0 }}>Noch nichts im Warenkorb</p>
              <p style={{ color: "var(--muted)", fontSize: 13, margin: 0, maxWidth: 220 }}>Stöber doch mal in den Kategorien – da ist bestimmt etwas für dich dabei.</p>
              <a href="#produkte" onClick={() => setCartOpen(false)} className="sw-pill-btn" style={{ marginTop: 8, background: "var(--accent)", color: "#fff" }}>
                Jetzt stöbern
              </a>
            </div>
          ) : (
            cartItems.map((item) => (
              <div key={item.key} style={{ display: "flex", gap: 12, padding: "14px 0", borderBottom: "1px solid var(--line)" }}>
                <div style={{ width: 52, height: 52, borderRadius: 12, background: item.images?.length ? "#F7F4EF" : `linear-gradient(155deg, ${item.hue}, ${item.hue}cc)`, flexShrink: 0, boxShadow: "0 4px 10px rgba(0,0,0,0.12)", position: "relative", overflow: "hidden" }}>
                  {item.images?.length ? (
                    <img src={item.images[0]} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
                  ) : (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <ProductIllustration id={item.id} size={30} color="rgba(255,255,255,0.9)" />
                    </div>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13.5, fontWeight: 500, margin: 0, lineHeight: 1.35 }}>{item.name}</p>
                  {item.personalText && (
                    <p style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 0" }}>{item.personalText}</p>
                  )}
                  {item.colorText && (
                    <p style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 0" }}>Farbe: {item.colorText}</p>
                  )}
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--muted)", margin: "4px 0 8px" }}>{formatPrice(item.price)}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--line)", borderRadius: 999, overflow: "hidden" }}>
                      <button onClick={() => changeQty(item.key, -1)} aria-label="Menge verringern" style={{ border: "none", background: "none", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--ink)" }}><Minus size={12} /></button>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, minWidth: 18, textAlign: "center" }}>{item.qty}</span>
                      <button onClick={() => changeQty(item.key, 1)} aria-label="Menge erhöhen" style={{ border: "none", background: "none", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--ink)" }}><Plus size={12} /></button>
                    </div>
                    <button onClick={() => removeItem(item.key)} aria-label="Entfernen" style={{ marginLeft: "auto", border: "none", background: "none", color: "var(--muted)", cursor: "pointer", display: "flex", alignItems: "center" }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ padding: "16px 20px 20px", borderTop: "1px solid var(--line)" }}>
          {!checkoutDone && cartItems.length > 0 && (
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <Tag size={13} color="var(--muted)" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  placeholder="Rabattcode"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  style={{ width: "100%", border: "1px solid var(--line)", borderRadius: 10, padding: "9px 12px 9px 30px", fontSize: 13, fontFamily: "var(--font-body)", outline: "none" }}
                />
              </div>
              <button
                onClick={applyDiscountCode}
                style={{ border: "1px solid var(--line)", background: "var(--surface)", borderRadius: 10, padding: "0 16px", fontSize: 13, fontWeight: 500, cursor: "pointer", color: "var(--ink)" }}
              >
                Anwenden
              </button>
            </div>
          )}
          {discountError && <p style={{ color: "#A32D2D", fontSize: 12, marginTop: -6, marginBottom: 10 }}>{discountError}</p>}
          {discountApplied && (
            <p style={{ color: "#0F6E56", fontSize: 12, marginTop: -6, marginBottom: 10 }}>
              Code „{discountApplied.code}" angewendet: -{Math.round(discountApplied.percent * 100)}%
            </p>
          )}

          <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 12, background: "rgba(168, 90, 50, 0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>
              <span>Zwischensumme</span>
              <span style={{ display: "flex", alignItems: "baseline", gap: 8, fontFamily: "var(--font-mono)" }}>
                {discountApplied && <span style={{ textDecoration: "line-through" }}>{formatPrice(subtotal)}</span>}
                <span>{formatPrice(discountedTotal)}</span>
              </span>
            </div>
            <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "var(--muted)", marginBottom: 6, gap: 8 }}>
              <span>Lieferland</span>
              <select
                value={shippingCountry}
                onChange={(e) => setShippingCountry(e.target.value)}
                disabled={checkoutDone}
                style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "4px 8px", fontSize: 13, background: "var(--surface)", color: "var(--ink)", fontFamily: "var(--font-body)" }}
              >
                {Object.entries(SHIPPING_RATES).map(([code, r]) => (
                  <option key={code} value={code}>{r.label}</option>
                ))}
              </select>
            </label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>
              <span>Versand ({shippingRate.days})</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>{shippingCost > 0 ? formatPrice(shippingCost) : "gratis"}</span>
            </div>
            {shippingCost > 0 && (
              <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "-4px 0 8px" }}>
                Noch {formatPrice(shippingRate.freeFrom - discountedTotal)} bis zum Gratisversand
              </p>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--line)", paddingTop: 8 }}>
              <span style={{ fontSize: 13.5, color: "var(--ink)", fontWeight: 600 }}>Gesamt</span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, fontSize: 17, color: "var(--accent-dark)" }}>{formatPrice(grandTotal)}</span>
            </div>
            <p style={{ fontSize: 10.5, color: "var(--muted)", margin: "6px 0 0", lineHeight: 1.4 }}>{TAX_NOTE}</p>
          </div>

          {!checkoutDone && (
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, gap: 6 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--muted)" }}><ShieldCheck size={13} /> Sichere Zahlung</span>
              <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--muted)" }}><Truck size={13} /> {shippingRate.days}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--muted)" }}><RotateCcw size={13} /> AT handgefertigt</span>
            </div>
          )}

          {checkoutDone ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, justifyContent: "center", padding: "16px 0" }}>
              <Logo size={40} withText={false} color="#0F6E56" accent="#0F6E56" />
              <span style={{ fontSize: 14, fontWeight: 500, color: "#0F6E56", textAlign: "center" }}>Bestellung gesendet – du erhältst eine Bestätigung per E-Mail.</span>
            </div>
          ) : (
            <>
              <input
                placeholder="Dein Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                style={{ width: "100%", border: "1px solid var(--line)", borderRadius: 10, padding: "10px 14px", fontSize: 13.5, fontFamily: "var(--font-body)", marginBottom: 8, outline: "none" }}
              />
              <input
                placeholder="Deine E-Mail-Adresse"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                style={{ width: "100%", border: "1px solid var(--line)", borderRadius: 10, padding: "10px 14px", fontSize: 13.5, fontFamily: "var(--font-body)", marginBottom: 10, outline: "none" }}
              />
              {sendError && (
                <p style={{ color: "#A32D2D", fontSize: 12.5, marginBottom: 8, wordBreak: "break-word" }}>{sendError}</p>
              )}
              {sending && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 0", color: "var(--muted)", fontSize: 13.5 }}>
                  <Loader2 size={14} className="sw-spin" /> Bestellung wird übermittelt…
                </div>
              )}
              {!customerName.trim() || !customerEmail.trim() ? (
                <p style={{ color: "var(--muted)", fontSize: 12.5, textAlign: "center", padding: "10px 0" }}>
                  Bitte Name und E-Mail ausfüllen, um mit PayPal zu bezahlen.
                </p>
              ) : !paypalReady ? (
                <p style={{ color: "var(--muted)", fontSize: 12.5, textAlign: "center", padding: "10px 0" }}>
                  PayPal wird geladen…
                </p>
              ) : null}
              <div ref={paypalRef} style={{ display: sending ? "none" : "block" }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
