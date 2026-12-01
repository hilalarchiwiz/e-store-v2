"use client";


import SiteIcon from '@/components/v2/SiteIcon';
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { useAppSelector } from "@/redux/store";
import { useDebounce } from "use-debounce";
import { useSession } from "@/lib/auth-client";
import { useHydrated } from "@/hooks/useHydrated";
import { productPath } from "@/lib/product-url";

interface HeaderProps {
  logo?: { logo?: string; dark_logo?: string; favicon?: string };
  highestDealDiscount?: number | null;
}

interface ProductResult {
  id: number;
  slug: string | null;
  title: string;
  images: string[];
  price: number;
  discountedPrice: number | null;
}

const NAV_LINKS = [
  { href: "/shop", label: "Shop", icon: "storefront" },
  { href: "/deals", label: "Deals", icon: "local_offer" },
  { href: "/blog", label: "Blog", icon: "article" },
  { href: "/about", label: "About", icon: "info" },
  { href: "/contact", label: "Contact", icon: "mail" },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const Header = ({ logo, highestDealDiscount }: HeaderProps) => {
  const { data: session } = useSession();
  const hydrated = useHydrated();
  const accountUser = hydrated ? session?.user : undefined;
  const accountName = accountUser?.name?.trim();
  const accountImage = accountUser?.image?.trim();
  const roleName = (
    session?.user as { roleName?: string } | undefined
  )?.roleName;
  const isAdmin = Boolean(roleName && roleName !== "user");
  const isSuperAdmin = roleName?.replace(/\s+/g, "").toLowerCase() === "superadmin";
  const accountInitials = isSuperAdmin
    ? "SA"
    : accountName
      ? getInitials(accountName)
      : "";
  const storedCartCount = useAppSelector((state) =>
    state.cartReducer.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const storedWishlistCount = useAppSelector(
    (state) => state.wishlistReducer.count,
  );
  const cartCount = hydrated ? storedCartCount : 0;
  const wishlistCount = hydrated ? storedWishlistCount : 0;
  const pathname = usePathname();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
  const [searchResults, setSearchResults] = useState<ProductResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopExpanded, setShopExpanded] = useState(false);
  const [shopCategories, setShopCategories] = useState<
    { id: number; name: string; slug: string | null; productCount: number }[] | null
  >(null);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const toggleShopCategories = async () => {
    const next = !shopExpanded;
    setShopExpanded(next);
    if (!next || shopCategories || categoriesLoading) return;
    setCategoriesLoading(true);
    try {
      const res = await fetch("/api/storefront/categories");
      const data = await res.json();
      setShopCategories(Array.isArray(data?.categories) ? data.categories : []);
    } catch {
      setShopCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  };
  const router = useRouter();

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    setMobileOpen(false);
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push(`/shop`);
    }
  };

  useEffect(() => {
    const fetchResults = async () => {
      if (debouncedSearchQuery.trim().length > 1) {
        setIsSearching(true);
        try {
          const res = await fetch(
            `/api/products?q=${encodeURIComponent(debouncedSearchQuery)}`,
          );
          const data = await res.json();
          setSearchResults(data.products || []);
          setShowDropdown(true);
        } catch (error) {
          console.error("Search error:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    };

    fetchResults();
  }, [debouncedSearchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 bg-page dark:bg-page border-b border-solid border-outline dark:border-outline px-3 py-3 sm:px-6 sm:py-4 md:px-10">
        <div className="max-w-400 mx-auto flex items-center justify-between gap-2 sm:gap-8">
          <div className="flex min-w-0 items-center gap-4 sm:gap-10">
            {/* Logo */}
            <Link href="/" className="flex shrink-0 items-center gap-2 text-primary">
              <span className="sr-only">Qaam.pk home</span>
              {logo?.logo || logo?.dark_logo ? (
                <>
                  {logo.logo && (
                    <Image
                      src={logo.logo}
                      alt="Logo (White)"
                      width={160}
                      height={48}
                      sizes="(min-width: 640px) 120px, 112px"
                      className={`h-7 w-28 object-contain sm:h-9 sm:w-30 ${logo.dark_logo ? "hidden dark:block" : ""}`}
                    />
                  )}
                  {logo.dark_logo && (
                    <Image
                      src={logo.dark_logo}
                      alt="Logo (Black)"
                      width={160}
                      height={48}
                      sizes="(min-width: 640px) 120px, 112px"
                      className={`h-7 w-28 object-contain sm:h-9 sm:w-30 ${logo.logo ? "dark:hidden block" : ""}`}
                    />
                  )}
                </>
              ) : (
                <>
                  <SiteIcon className="text-3xl font-bold">
                    eco
                  </SiteIcon>
                  <span className="text-foreground dark:text-foreground text-2xl font-medium leading-tight tracking-[-0.015em]">
                    Qaam.pk
                  </span>
                </>
              )}
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-8">
              {NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.href || pathname.startsWith(link.href + "/");

                return (
                  <Link
                    key={link.href}
                    className={`relative text-sm font-semibold leading-normal transition-colors hover:text-primary ${
                      isActive
                        ? "text-primary"
                        : "text-foreground dark:text-foreground"
                    }`}
                    href={link.href}
                    prefetch={false}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {link.href === "/deals" && highestDealDiscount && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-red-500 px-1.5 py-0.5 text-[8px] font-medium uppercase leading-none tracking-wide text-white shadow-sm">
                        Up to {highestDealDiscount}% off
                      </span>
                    )}
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex min-w-0 flex-1 justify-end items-center gap-1 sm:gap-4">
            {/* Desktop Search */}
            <div className="hidden md:block flex-1 max-w-md relative" ref={searchRef}>
              <form
                onSubmit={handleSearch}
                className="flex items-stretch rounded-lg h-10 bg-surface dark:bg-surface border border-transparent focus-within:border-primary transition-all"
              >
                <div className="flex w-10 shrink-0 items-center justify-center pl-4 text-muted">
                  {isSearching ? (
                    <div className="size-4 border-2 border-primary border-t-transparent animate-spin rounded-full" />
                  ) : (
                    <SiteIcon >search</SiteIcon>
                  )}
                </div>
                <input
                  className="min-w-0 w-full border-none bg-transparent focus:ring-0 text-sm placeholder:text-muted px-4"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.length > 1) {
                      setShowDropdown(true);
                    } else {
                      setShowDropdown(false);
                      setSearchResults([]);
                    }
                  }}
                  onFocus={() => searchQuery.length > 1 && setShowDropdown(true)}
                />
              </form>

              {/* Autocomplete Dropdown */}
              {showDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-surface dark:bg-surface rounded-xl shadow-2xl border border-outline dark:border-outline overflow-hidden z-50 max-h-[400px] overflow-y-auto">
                  {isSearching && searchResults.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted flex items-center justify-center gap-2">
                      <div className="size-4 border-2 border-primary border-t-transparent animate-spin rounded-full" />
                      Searching...
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="py-2">
                      {searchResults.map((product) => (
                        <Link
                          key={product.id}
                          href={productPath(product)}
                          onClick={() => {
                            setShowDropdown(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center gap-4 px-4 py-3 hover:bg-surface dark:hover:bg-surface tracking-[1.5px] transition-colors group"
                        >
                          <div className="size-12 rounded-lg overflow-hidden bg-icon-surface dark:bg-icon-surface flex-shrink-0">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted">
                                <SiteIcon >image</SiteIcon>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-foreground dark:text-foreground truncate">
                              {product.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-1">
                              {product.discountedPrice ? (
                                <>
                                  <span className="text-primary font-bold text-sm">
                                    PKR {(product.price * (100 - product.discountedPrice) / 100).toFixed(2)}
                                  </span>
                                  <span className="text-xs text-muted line-through">
                                    PKR {product.price}
                                  </span>
                                </>
                              ) : (
                                <span className="text-sm font-bold text-foreground dark:text-foreground">
                                  PKR {product.price}
                                </span>
                              )}
                            </div>
                          </div>
                          <SiteIcon className="text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                            chevron_right
                          </SiteIcon>
                        </Link>
                      ))}
                    </div>
                  ) : !isSearching && searchQuery.length > 1 ? (
                    <div className="p-4 text-center text-sm text-muted">
                      No products found for &quot;{searchQuery}&quot;
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="flex shrink-0 gap-1 sm:gap-2 [&>*]:shrink-0">
              <ThemeToggle />

              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="relative flex size-9 items-center justify-center rounded-lg bg-icon-surface text-foreground transition-colors hover:bg-primary/20 dark:bg-icon-surface dark:text-foreground sm:size-10"
              >
                <span className="sr-only">Wishlist</span>
                <SiteIcon className="text-xl">favorite</SiteIcon>
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary text-white text-[10px] font-bold leading-none">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link
                href="/cart"
                className="relative flex size-9 items-center justify-center rounded-lg bg-icon-surface text-foreground transition-colors hover:bg-primary/20 dark:bg-icon-surface dark:text-foreground sm:size-10"
              >
                <span className="sr-only">Shopping cart</span>
                <SiteIcon className="text-xl">shopping_cart</SiteIcon>
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary text-white text-[10px] font-bold leading-none">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              {/* Account */}
              <Link
                href={isAdmin ? "/admin" : "/dashboard"}
                aria-label={
                  accountName ? `Open ${accountName}'s account` : "Open account"
                }
                title={accountName || "My Account"}
                className="hidden size-10 items-center justify-center overflow-hidden rounded-lg bg-primary text-white transition-colors hover:bg-primary-dark sm:flex"
              >
                <span className="sr-only">My account</span>
                {accountImage ? (
                  <img
                    src={accountImage}
                    alt={`${accountName || "User"} profile`}
                    width={40}
                    height={40}
                    className="size-full object-cover"
                  />
                ) : accountInitials ? (
                  <span className="text-sm font-medium tracking-wide">
                    {accountInitials}
                  </span>
                ) : (
                  <SiteIcon className="text-xl">person</SiteIcon>
                )}
              </Link>

              {/* Hamburger — visible only below lg */}
              <button
                onClick={() => setMobileOpen((o) => !o)}
                aria-label="Toggle navigation menu"
                className="flex size-9 items-center justify-center rounded-lg bg-icon-surface text-foreground transition-colors hover:bg-primary/20 dark:bg-icon-surface dark:text-foreground sm:size-10 lg:hidden"
              >
                <SiteIcon
                  className={`transition-transform duration-300 ${mobileOpen ? "rotate-90" : ""}`}
                >
                  {mobileOpen ? "close" : "menu"}
                </SiteIcon>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Mobile Sidebar ── */}
      {/* Backdrop */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer panel */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[300px] bg-white dark:bg-page shadow-2xl flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer top bar */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline dark:border-outline">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-primary">
            <span className="sr-only">Qaam.pk home</span>
            {logo?.logo || logo?.dark_logo ? (
              <>
                {logo.logo && (
                  <Image src={logo.logo} alt="Logo" width={160} height={48} sizes="107px" className={`h-8 w-[107px] object-contain ${logo.dark_logo ? "hidden dark:block" : ""}`} />
                )}
                {logo.dark_logo && (
                  <Image src={logo.dark_logo} alt="Logo" width={160} height={48} sizes="107px" className={`h-8 w-[107px] object-contain ${logo.logo ? "dark:hidden block" : ""}`} />
                )}
              </>
            ) : (
              <>
                <SiteIcon className="text-2xl">eco</SiteIcon>
                <span className="text-foreground dark:text-foreground text-xl font-medium">Qaam.pk</span>
              </>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="size-9 rounded-full flex items-center justify-center bg-icon-surface dark:bg-icon-surface text-foreground dark:text-foreground hover:bg-red-100 dark:hover:bg-red-900/30 hover:text-red-500 transition-all"
          >
            <SiteIcon className="text-[20px]">close</SiteIcon>
          </button>
        </div>

        {/* Mobile Search */}
        <div className="px-4 py-4 border-b border-outline dark:border-outline">
          <form
            onSubmit={handleSearch}
            role="search"
            className="flex items-center rounded-xl h-12 bg-surface dark:bg-surface border border-transparent focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all pl-4 pr-1.5 gap-2"
          >
            <SiteIcon className="text-muted shrink-0">search</SiteIcon>
            <input
              type="search"
              enterKeyHint="search"
              aria-label="Search products"
              className="flex-1 min-w-0 h-full border-none bg-transparent outline-none focus:outline-none focus:ring-0 text-sm placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="shrink-0 size-7 flex items-center justify-center rounded-full text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <SiteIcon className="text-[13px]">close</SiteIcon>
              </button>
            )}
            <button
              type="submit"
              aria-label="Search"
              disabled={!searchQuery.trim()}
              className="shrink-0 size-9 flex items-center justify-center rounded-lg bg-primary text-white shadow-md shadow-primary/30 transition-all active:scale-95 disabled:bg-transparent disabled:text-muted disabled:shadow-none disabled:opacity-0 disabled:pointer-events-none disabled:scale-75"
            >
              <SiteIcon className="text-[15px]">arrow_forward</SiteIcon>
            </button>
          </form>
          {searchQuery.trim() && (
            <p className="mt-2 px-1 text-[11px] text-muted">
              Press <span className="font-semibold text-foreground">Enter</span> or tap{" "}
              <span className="inline-flex items-center justify-center size-4 rounded bg-primary text-white align-middle">
                <SiteIcon className="text-[9px]">arrow_forward</SiteIcon>
              </span>{" "}
              to see results
            </p>
          )}
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-1">
          <p className="text-[10px] font-medium text-muted uppercase tracking-[0.2em] px-3 mb-2">
            Navigation
          </p>

          {NAV_LINKS.map((link, idx) => {
            const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
            if (link.href === "/shop") {
              return (
                <div key={link.href} className="flex flex-col">
                  <div
                    style={{ transitionDelay: mobileOpen ? `${idx * 50 + 80}ms` : "0ms" }}
                    className={`flex items-center rounded-2xl font-semibold text-sm transition-all duration-200 ${
                      isActive
                        ? "bg-primary text-white shadow-lg shadow-primary/30"
                        : "text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface"
                    }`}
                  >
                    <Link
                      href={link.href}
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className={`flex-1 flex items-center gap-4 pl-4 py-3.5 group ${isActive ? "" : "hover:text-primary"}`}
                    >
                      <SiteIcon
                        className={`text-[20px] transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? "" : "text-primary"
                        }`}
                      >
                        {link.icon}
                      </SiteIcon>
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      onClick={toggleShopCategories}
                      aria-expanded={shopExpanded}
                      aria-controls="mobile-shop-categories"
                      aria-label={shopExpanded ? "Hide categories" : "Show categories"}
                      className={`shrink-0 size-11 mr-1 flex items-center justify-center rounded-xl transition-colors ${
                        isActive ? "hover:bg-white/15" : "text-gray-400 dark:text-muted hover:bg-black/5 dark:hover:bg-white/10"
                      }`}
                    >
                      <SiteIcon
                        className={`text-[16px] transition-transform duration-200 ${shopExpanded ? "rotate-90" : ""}`}
                      >
                        chevron_right
                      </SiteIcon>
                    </button>
                  </div>

                  {shopExpanded && (
                    <div
                      id="mobile-shop-categories"
                      className="ml-6 mt-1 mb-1 pl-4 border-l-2 border-primary/20 flex flex-col gap-0.5"
                    >
                      {categoriesLoading && (
                        <p className="px-3 py-2.5 text-xs text-muted">Loading categories…</p>
                      )}
                      {!categoriesLoading && shopCategories?.length === 0 && (
                        <p className="px-3 py-2.5 text-xs text-muted">No categories found</p>
                      )}
                      {shopCategories?.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/shop?category=${cat.slug ?? cat.id}`}
                          prefetch={false}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface hover:text-primary transition-colors"
                        >
                          <span className="truncate">{cat.name}</span>
                          <span className="shrink-0 text-[10px] font-semibold text-muted bg-surface dark:bg-white/5 rounded-full px-2 py-0.5">
                            {cat.productCount}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                onClick={() => setMobileOpen(false)}
                style={{ transitionDelay: mobileOpen ? `${idx * 50 + 80}ms` : "0ms" }}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 group ${
                  isActive
                    ? "bg-primary text-white shadow-lg shadow-primary/30"
                    : "text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface hover:text-primary"
                }`}
              >
                <SiteIcon
                  className={`text-[20px] transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? "" : "text-primary"
                  }`}
                >
                  {link.icon}
                </SiteIcon>
                {link.label}
                {link.href === "/deals" && highestDealDiscount && (
                  <span
                    className={`ml-auto rounded-full px-2 py-1 text-[9px] font-medium uppercase tracking-wide ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-red-500 text-white"
                    }`}
                  >
                    Up to {highestDealDiscount}% off
                  </span>
                )}
                {!isActive && (
                  <SiteIcon className={`${link.href === "/deals" && highestDealDiscount ? "ml-0" : "ml-auto"} text-[16px] text-gray-300 dark:text-muted`}>
                    chevron_right
                  </SiteIcon>
                )}
              </Link>
            );
          })}

          <div className="h-px bg-surface dark:bg-surface my-4" />
          <p className="text-[10px] font-medium text-muted uppercase tracking-[0.2em] px-3 mb-2">
            Account
          </p>

          <Link
            href={isAdmin ? "/admin" : "/dashboard"}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold text-sm text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface hover:text-primary transition-all group"
          >
            <SiteIcon className="text-[20px] text-primary group-hover:scale-110 transition-transform">
              {isAdmin ? "admin_panel_settings" : "person"}
            </SiteIcon>
            {isAdmin ? "Admin Dashboard" : "My Account"}
            <SiteIcon className="text-[16px] ml-auto text-gray-300 dark:text-muted">
              chevron_right
            </SiteIcon>
          </Link>

          <Link
            href="/wishlist"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold text-sm text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface hover:text-primary transition-all group"
          >
            <SiteIcon className="text-[20px] text-primary group-hover:scale-110 transition-transform">
              favorite
            </SiteIcon>
            Wishlist
            {wishlistCount > 0 && (
              <span className="ml-auto bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold text-sm text-foreground dark:text-foreground hover:bg-surface dark:hover:bg-surface hover:text-primary transition-all group"
          >
            <SiteIcon className="text-[20px] text-primary group-hover:scale-110 transition-transform">
              shopping_cart
            </SiteIcon>
            Cart
            {cartCount > 0 && (
              <span className="ml-auto bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {cartCount}
              </span>
            )}
          </Link>
        </nav>
      </aside>
    </>
  );
};

export default Header;
