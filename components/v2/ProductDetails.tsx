"use client";


import SiteIcon from '@/components/v2/SiteIcon';
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Button from "@/components/v2/Button";
import ProductCard from "@/components/v2/ProductCard";
import ReviewForm from "@/components/v2/ReviewForm";
import ProductSpecifications from "@/components/v2/ProductSpecifications";
import ImageLightbox from "@/components/v2/ImageLightbox";
import { addToCart } from "@/lib/action/cart.action";
import { useWishlist } from "@/hooks/useWishlist";
import { toast } from "react-hot-toast";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { addItemToCart } from "@/redux/features/cart-slice";

const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? ""
).replace(/\D/g, "");

interface Product {
  additionalInfo: any;
  id: number;
  title: string;
  description: string;
  price: number;
  discountedPrice?: number | null;
  warranty?: string | null;
  images: string[];
  specifications: any;
  rating: number;
  reviews: number;
  reviewsList?: any[];
  quantity?: number;
  category?: { id?: number | null; slug?: string | null; title: string } | null;
  grading?: {
    id: number;
    title: string;
    description?: string | null;
  } | null;
}

interface ProductDetailsProps {
  product: Product;
  relatedProducts: any[];
}

const ProductDetails: React.FC<ProductDetailsProps> = ({
  product,
  relatedProducts,
}) => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const maxQty = product.quantity ?? 99;
  const isOutOfStock = maxQty <= 0;

  const [selectedImage, setSelectedImage] = useState(
    product.images[0] || "/images/placeholder-product.jpg",
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<
    "description" | "specifications" | "reviews"
  >("description");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewsList, setReviewsList] = useState<any[]>(
    product.reviewsList || [],
  );
  const [cartLoading, setCartLoading] = useState(false);
  const [cartBlockedLabel, setCartBlockedLabel] = useState<string | null>(null);
  const cartRequestPending = useRef(false);
  const [buyLoading, setBuyLoading] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [customOffer, setCustomOffer] = useState("");
  const [zoomed, setZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const galleryImages =
    product.images.length > 0
      ? product.images
      : ["/images/placeholder-product.jpg"];
  const selectedIndex = Math.max(0, galleryImages.indexOf(selectedImage));

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  const inWishlist = isInWishlist(product.id);
  // discountedPrice in DB is a percentage (e.g. 20 = 20% off)
  const discountPercent =
    product.discountedPrice && product.discountedPrice > 0
      ? product.discountedPrice
      : null;
  const displayPrice = discountPercent
    ? product.price - (product.price * discountPercent) / 100
    : product.price;
  const hasDiscount = !!discountPercent;

  const handleAddToCart = async () => {
    if (
      cartLoading ||
      isOutOfStock ||
      cartBlockedLabel ||
      cartRequestPending.current
    )
      return;
    cartRequestPending.current = true;
    setCartLoading(true);
    try {
      const result = await addToCart(product.id, quantity);
      if (result.success) {
        dispatch(
          addItemToCart({
            id: product.id,
            title: product.title,
            price: product.price,
            discountedPrice: product.discountedPrice ?? product.price,
            quantity,
            images: product.images,
          }),
        );
        toast.success("Added to cart!");
      } else {
        if (/out of stock/i.test(result.error ?? "")) {
          setCartBlockedLabel("Out of Stock");
        } else if (/maximum available stock/i.test(result.error ?? "")) {
          setCartBlockedLabel("Limit Reached");
        }
        toast.error(result.error ?? "Failed to add to cart");
      }
    } finally {
      cartRequestPending.current = false;
      setCartLoading(false);
    }
  };

  const handleBuyNow = async () => {
    if (buyLoading || isOutOfStock) return;
    setBuyLoading(true);
    const result = await addToCart(product.id, quantity);
    setBuyLoading(false);
    if (result.success) {
      dispatch(
        addItemToCart({
          id: product.id,
          title: product.title,
          price: product.price,
          discountedPrice: product.discountedPrice ?? product.price,
          quantity,
          images: product.images,
        }),
      );
      router.push("/checkout");
    } else if (result.error?.toLowerCase().includes("maximum")) {
      // Item is already in cart at max stock â€” navigate to checkout anyway
      router.push("/checkout");
    } else {
      toast.error(result.error ?? "Failed to add to cart");
    }
  };

  const openWhatsApp = (message: string) => {
    if (!WHATSAPP_NUMBER) {
      toast.error("WhatsApp not configured");
      return;
    }

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const getProductUrl = () =>
    typeof window !== "undefined" ? window.location.href : "";

  const handleWhatsApp = () => {
    if (isOutOfStock) {
      openWhatsApp(
        `Hi! This product is showing *out of stock*: *${product.title}*\n${getProductUrl()}\n\nPlease let me know when it is available again.`,
      );
      return;
    }
    openWhatsApp(
      `Hi! I'm interested in: *${product.title}*\nPrice: PKR ${Number(displayPrice).toLocaleString()}\nQuantity: ${quantity}\n${getProductUrl()}\n\nPlease provide more details.`,
    );
  };

  const handleCustomOffer = () => {
    const offer = customOffer.trim();

    if (!offer) {
      toast.error("Please write your offer or question");
      return;
    }

    openWhatsApp(
      `Hi! I would like to make a custom offer for: *${product.title}*\nListed price: PKR ${Number(displayPrice).toLocaleString()}\nQuantity: ${quantity}\n${getProductUrl()}\n\nMy offer / message:\n${offer}`,
    );
  };

  const handleShare = (platform: string) => {
    // 1. Get and validate URL
    const currentUrl = typeof window !== "undefined" ? window.location.href : "";
    if (!currentUrl) return;

    // 2. Handle Copy to Clipboard
    if (platform === "copy") {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(currentUrl)
          .then(() => toast.success("Link copied to clipboard!"))
          .catch(() => toast.error("Failed to copy link"));
      } else {
        // Fallback for older mobile browsers or non-HTTPS environments
        const textArea = document.createElement("textarea");
        textArea.value = currentUrl;
        document.body.appendChild(textArea);
        textArea.select();
        try {
          document.execCommand("copy");
          toast.success("Link copied to clipboard!");
        } catch (err) {
          toast.error("Failed to copy link");
        }
        document.body.removeChild(textArea);
      }
      setShowShare(false);
      return;
    }

    // 3. Generate Share Links
    const encodedUrl = encodeURIComponent(currentUrl);
    const encodedText = encodeURIComponent(`Check out ${product.title} - PKR ${Number(displayPrice).toLocaleString()}`);

    const links: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer.php?u=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    };

    const targetUrl = links[platform];

    // 4. Safety check to ensure the platform exists in our record
    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer,width=600,height=500");
    } else {
      console.error(`Platform "${platform}" is not supported.`);
    }

    setShowShare(false);
  };

  const shareRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showShare) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) {
        setShowShare(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showShare]);

  return (
    <div className="flex flex-col gap-12">
      {/* Top Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
        {/* Image Gallery */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div
            className="relative aspect-square bg-surface dark:bg-surface rounded-2xl sm:rounded-3xl overflow-hidden border border-outline dark:border-white/5 select-none"
            onMouseEnter={() => setZoomed(true)}
            onMouseLeave={() => setZoomed(false)}
            onMouseMove={handleMouseMove}
            onClick={() => {
              setZoomed(false);
              setLightboxOpen(true);
            }}
            role="button"
            tabIndex={0}
            aria-label="Open image viewer"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
            style={{ cursor: "zoom-in" }}
          >
            <img
              src={selectedImage}
              alt={product.title}
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain p-4 sm:p-8 transition-transform duration-150 ease-out"
              style={{
                transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                transform: zoomed ? "scale(2.4)" : "scale(1)",
              }}
            />
            {!zoomed && (
              <div className="absolute bottom-3 right-3 bg-black/40 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 pointer-events-none backdrop-blur-sm">
                <SiteIcon className="text-[14px]">
                  zoom_in
                </SiteIcon>
                <span className="hidden lg:inline">Hover to zoom · click to expand</span>
                <span className="lg:hidden">Tap to expand</span>
              </div>
            )}
          </div>
          {lightboxOpen && (
          <ImageLightbox
            images={galleryImages}
            initialIndex={selectedIndex}
            alt={product.title}
            open={lightboxOpen}
            onClose={() => setLightboxOpen(false)}
            onIndexChange={(i) => setSelectedImage(galleryImages[i])}
          />
          )}
          <div className="flex flex-wrap gap-2.5 sm:gap-4 overflow-x-auto pb-2 no-scrollbar">
            {product.images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImage(img)}
                className={`size-16 sm:size-24 rounded-lg sm:rounded-xl border-2 shrink-0 overflow-hidden p-1.5 sm:p-2 transition-all ${selectedImage === img ? "border-primary bg-primary/5" : "border-transparent bg-icon-surface dark:bg-icon-surface"}`}
              >
                <img
                  src={img}
                  alt={`View ${idx + 1}`}
                  className="w-full h-full object-contain"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex flex-col gap-4 sm:gap-5">
          {/* Category badge */}
          {product.category && (
            <Link
              href={`/shop?category=${(product.category.slug || product.category.id) ?? ""}`}
              className="inline-flex w-fit items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium uppercase tracking-widest px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
            >
              <SiteIcon className="text-[14px]">
                category
              </SiteIcon>
              {product.category.title}
            </Link>
          )}

          {/* Rating */}
          <div className="flex items-center gap-1 text-yellow-500">
            {[...Array(5)].map((_, i) => (
              <SiteIcon
                key={i}
                className={`text-lg sm:text-xl ${i < Math.floor(product.rating || 0) ? "fill-1" : ""}`}
              >
                {i < Math.floor(product.rating || 0) ? "star" : "star_border"}
              </SiteIcon>
            ))}
            <span className="text-xs sm:text-sm text-muted font-medium ml-2">
              ({product.reviews || 0} reviews)
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-3xl font-medium text-foreground dark:text-foreground leading-tight">
            {product.title}
          </h1>

          {/* Price */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <div className="flex flex-col">
              {hasDiscount && (
                <span className="text-xs sm:text-sm text-muted line-through font-medium whitespace-nowrap">
                  PKR {Number(product.price).toLocaleString()}
                </span>
              )}
              <span className="text-2xl sm:text-3xl md:text-4xl font-medium text-primary whitespace-nowrap">
                PKR {Number(displayPrice).toLocaleString()}
              </span>
            </div>
            {hasDiscount && (
              <span className="bg-red-500 text-white text-[10px] font-medium uppercase tracking-tighter px-2.5 py-1 rounded-lg shadow-lg shadow-red-500/20 animate-pulse whitespace-nowrap">
                Save {Math.round(discountPercent ?? 0)}%
              </span>
            )}
          </div>

         

          <div
            className="product-rich-text prose dark:prose-invert max-w-none text-sm sm:text-base text-muted dark:text-muted leading-relaxed font-medium whitespace-pre-line"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />

          {/* Warranty */}
          {product.warranty && (
            <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl px-4 py-3">
              <SiteIcon className="text-blue-500">
                verified
              </SiteIcon>
              <div>
                <p className="text-[10px] font-medium text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-0.5">
                  Warranty
                </p>
                <p className="text-xs sm:text-sm font-semibold text-blue-800 dark:text-blue-300">
                  {product.warranty}
                </p>
              </div>
            </div>
          )}

           {isOutOfStock && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/30 dark:bg-red-500/10"
            >
              <SiteIcon className="text-red-500">cancel</SiteIcon>
              <div>
                <p className="text-sm sm:text-base font-semibold text-red-700 dark:text-red-400">
                  Out of Stock
                </p>
                <p className="text-xs sm:text-sm text-red-600/80 dark:text-red-300/80">
                  This item is currently unavailable and cannot be ordered. Ask us on WhatsApp to be told when it is back.
                </p>
              </div>
            </div>
          )}

          {product.grading && (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs sm:text-sm font-semibold">
                {product.grading.title}
              </span>

              {product.grading.description && (
                <div className="relative group">
                  <SiteIcon className="text-muted text-[18px] cursor-help">
                    info
                  </SiteIcon>

                  <div className="absolute left-1/2 -translate-x-1/2 top-7 w-72 bg-slate-900 text-white rounded-xl p-4 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                    <h4 className="font-semibold mb-2">
                      {product.grading.title}
                    </h4>

                    <p className="text-slate-300 text-sm">
                      {product.grading.description}
                    </p>

                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-slate-900" />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="h-px bg-surface dark:bg-white/10 w-full"></div>

          {/* Qty + Add to Cart + Wishlist */}
          <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center">
            {!isOutOfStock && (
            <div className="flex items-center border border-outline dark:border-white/10 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 bg-white dark:bg-surface shrink-0">
              <button
                onClick={() => setQuantity((p) => Math.max(1, p - 1))}
                disabled={isOutOfStock || quantity <= 1}
                className="size-8 sm:size-9 flex items-center justify-center text-muted hover:text-primary transition-colors disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SiteIcon className="text-base sm:text-xl">remove</SiteIcon>
              </button>
              <span className="w-8 sm:w-10 text-center font-bold text-base sm:text-lg">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((p) => Math.min(maxQty, p + 1))}
                disabled={isOutOfStock || quantity >= maxQty}
                className="size-8 sm:size-9 flex items-center justify-center text-muted hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <SiteIcon className="text-base sm:text-xl">add</SiteIcon>
              </button>
            </div>
            )}
            <Button
              fullWidth
              icon={isOutOfStock ? "remove_shopping_cart" : "shopping_cart"}
              className={`flex-1 rounded-xl py-3 sm:py-3.5 text-xs sm:text-base font-bold min-w-[130px] ${isOutOfStock ? "!bg-gray-200 !text-gray-500 dark:!bg-white/10 dark:!text-gray-400 !shadow-none !opacity-100" : ""}`}
              onClick={handleAddToCart}
              isLoading={cartLoading}
              disabled={isOutOfStock || Boolean(cartBlockedLabel)}
            >
              {isOutOfStock ? "Out of Stock" : cartBlockedLabel || "Add to Cart"}
            </Button>
            <button
              onClick={() => toggleWishlist(product.id)}
              title={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
              className={`size-11 sm:size-12 shrink-0 rounded-xl border-2 flex items-center justify-center transition-all ${inWishlist ? "border-red-400 bg-red-50 dark:bg-red-500/10 text-red-500" : "border-outline dark:border-white/10 text-muted hover:border-red-300 hover:text-red-500"}`}
            >
              <SiteIcon
                className={`${inWishlist ? "fill-1" : ""}`}
              >
                favorite
              </SiteIcon>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 my-2">
            {/* Buy Now */}
            {!isOutOfStock && (
            <Button
              fullWidth
              icon="bolt"
              variant="secondary"
              className="rounded-xl h-12 sm:h-14 !py-0 text-xs font-medium uppercase tracking-widest whitespace-nowrap flex-1 !bg-gray-900 !text-white hover:!bg-black shadow-lg shadow-black/10 dark:!bg-white dark:!text-gray-900 dark:hover:!bg-gray-200"
              onClick={handleBuyNow}
              isLoading={buyLoading}
              disabled={isOutOfStock}
            >
              Buy Now
            </Button>
            )}

            {/* Share */}
            <div className="relative flex-1" ref={shareRef}>
              <button
                onClick={() => setShowShare((p) => !p)}
                className={`w-full h-12 sm:h-14 flex items-center justify-center gap-2 border-2 font-medium rounded-xl transition-all active:scale-[0.98] text-xs sm:text-sm uppercase tracking-widest
        ${showShare
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-outline dark:border-white/10 bg-white dark:bg-white/5 text-foreground dark:text-muted hover:border-primary/50 hover:text-primary"
                  }`}
              >
                <SiteIcon className="text-[18px]">share</SiteIcon>
                Share
              </button>

              {showShare && (
                <div className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 w-56 bg-surface dark:bg-surface border border-outline dark:border-white/10 rounded-2xl shadow-2xl shadow-black/10 p-2 z-50">
                  {/* Arrow */}
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-surface dark:bg-surface border-r border-b border-outline dark:border-white/10 rotate-45" />

                  <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-muted px-3 pt-2 pb-1">
                    Share this product
                  </p>

                  {/* Facebook */}
                  <button
                    onClick={() => handleShare("facebook")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                  >
                    <div className="size-8 rounded-lg bg-[#1877F2]/10 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 fill-[#1877F2]" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    </div>
                    <span className="text-sm font-bold text-foreground dark:text-muted">Facebook</span>
                  </button>

                  {/* X / Twitter */}
                  <button
                    onClick={() => handleShare("twitter")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface dark:hover:bg-white/10 transition-colors"
                  >
                    <div className="size-8 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 fill-black dark:fill-white" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.258 5.63 5.906-5.63Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </div>
                    <span className="text-sm font-bold text-foreground dark:text-muted">X (Twitter)</span>
                  </button>

                  {/* WhatsApp */}
                  <button
                    onClick={() => handleShare("whatsapp")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-green-50 dark:hover:bg-green-500/10 transition-colors"
                  >
                    <div className="size-8 rounded-lg bg-[#25D366]/10 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 fill-[#25D366]" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                      </svg>
                    </div>
                    <span className="text-sm font-bold text-foreground dark:text-muted">WhatsApp</span>
                  </button>

                  <div className="h-px bg-surface dark:bg-white/10 mx-3 my-1" />

                  {/* Copy Link */}
                  <button
                    onClick={() => handleShare("copy")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface dark:hover:bg-white/10 transition-colors"
                  >
                    <div className="size-8 rounded-lg bg-icon-surface dark:bg-white/10 flex items-center justify-center shrink-0">
                      <SiteIcon className="text-[16px] text-muted dark:text-muted">link</SiteIcon>
                    </div>
                    <span className="text-sm font-bold text-foreground dark:text-muted">Copy link</span>
                  </button>
                </div>
              )}
            </div>

            {/* WhatsApp Order */}
            <button
              onClick={handleWhatsApp}
              className={`w-full sm:flex-1 h-12 sm:h-14 flex items-center justify-center gap-2.5 active:scale-[0.98] font-medium rounded-xl transition-all group ${isOutOfStock
                ? "border-2 border-[#25D366]/40 bg-transparent text-[#159447] dark:text-[#25D366] hover:bg-[#25D366]/10"
                : "bg-[#25D366] hover:bg-[#20bd5a] hover:shadow-lg hover:shadow-green-500/25 text-white"
                }`}
            >
              <svg className={`w-5 h-5 shrink-0 ${isOutOfStock ? "fill-current" : "fill-white"} group-hover:rotate-12 transition-transform`} viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span className="uppercase tracking-widest text-xs whitespace-nowrap">
                {isOutOfStock ? "Ask when available" : "Order on WhatsApp"}
              </span>
            </button>
          </div>

          {/* Custom offer (hidden when out of stock so customers can't place offers on unavailable items) */}
          {!isOutOfStock && (
          <div className="rounded-2xl border border-[#25D366]/30 bg-[#25D366]/5 p-4 sm:p-5">
            <div className="mb-3 flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#159447]">
                <SiteIcon >request_quote</SiteIcon>
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-medium text-foreground dark:text-foreground !tracking-[1.5px]">
                  Make a Custom Offer
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-muted dark:text-muted">
                  Write your offer or question and send it directly to us on WhatsApp.
                </p>
              </div>
            </div>

            <label htmlFor="custom-offer" className="sr-only">
              Your custom offer or question about {product.title}
            </label>
            <textarea
              id="custom-offer"
              value={customOffer}
              onChange={(event) => setCustomOffer(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Example: Can you offer a better price for this item?"
              className="w-full resize-none rounded-xl border border-outline bg-white px-3.5 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/15 dark:border-white/10 dark:bg-surface dark:text-foreground"
            />

            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[11px] font-medium text-muted">
                Product details and selected quantity are added automatically.
              </span>
              <button
                type="button"
                onClick={handleCustomOffer}
                disabled={!customOffer.trim()}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-xs font-medium uppercase tracking-wider text-white transition-all hover:bg-[#20bd5a] hover:shadow-lg hover:shadow-green-500/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-none"
              >
                <svg className="size-4 fill-white" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                Send Offer
              </button>
            </div>
          </div>
          )}

          <div className="flex flex-col gap-2 text-xs sm:text-sm text-muted font-medium">
            <div className="flex items-center gap-3">
              <div className="size-7 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                <SiteIcon className="text-[16px]">
                  local_shipping
                </SiteIcon>
              </div>
              <span>Free Shipping all over pakistan</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <SiteIcon className="text-[16px]">
                  verified_user
                </SiteIcon>
              </div>
              <span>Secure Payment</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section */}
      <div className="min-w-0 flex flex-col gap-6 sm:gap-8">
        <div className="flex border-b border-outline dark:border-white/10 overflow-x-auto no-scrollbar">
          {["description", "specifications", "reviews"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 sm:px-8 py-3 sm:py-4 font-bold text-xs sm:text-sm uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground dark:hover:text-white"}`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="min-w-0 py-6 animate-in fade-in duration-500">
          {activeTab === "description" && (
            <div className="product-rich-text prose prose-lg dark:prose-invert max-w-none text-muted dark:text-muted">
              {product.additionalInfo ? (
                <div dangerouslySetInnerHTML={{ __html: product.additionalInfo }} />
              ) : (
                <p>No additional description available for this product.</p>
              )}
            </div>
          )}
          <div hidden={activeTab !== "specifications"}>
            <ProductSpecifications specifications={product.specifications} />
          </div>
          {activeTab === "reviews" && (
            <div className="flex flex-col gap-8">
              {!showReviewForm ? (
                <>
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold tracking-[1.5px]">
                      {reviewsList.length} Reviews
                    </h3>
                    <Button onClick={() => setShowReviewForm(true)}>
                      Write a Review
                    </Button>
                  </div>
                  {reviewsList.length > 0 ? (
                    <div className="flex flex-col gap-6">
                      {reviewsList.map((review: any) => (
                        <div
                          key={review.id}
                          className="bg-surface dark:bg-surface p-6 rounded-2xl flex flex-col gap-3"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-foreground dark:text-foreground">
                                {review.name || "Anonymous"}
                              </span>
                              <p className="text-xs text-muted">
                                {new Date(
                                  review.createdAt,
                                ).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex text-yellow-500">
                              {[...Array(5)].map((_, i) => (
                                <SiteIcon
                                  key={i}
                                  className={`text-sm ${i < review.rating ? "fill-1" : ""}`}
                                >
                                  {i < review.rating ? "star" : "star_border"}
                                </SiteIcon>
                              ))}
                            </div>
                          </div>
                          <p className="text-muted dark:text-muted">
                            {review.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center gap-4">
                      <div className="size-20 bg-icon-surface dark:bg-icon-surface rounded-full flex items-center justify-center text-muted">
                        <SiteIcon className="text-4xl">
                          rate_review
                        </SiteIcon>
                      </div>
                      <h3 className="text-xl font-bold tracking-[1.5px]">No Reviews Yet</h3>
                      <p className="text-muted">
                        Be the first to review this product!
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => setShowReviewForm(true)}
                      >
                        Write a Review
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <ReviewForm
                  productId={product.id}
                  onSuccess={(newReview) => {
                    setReviewsList((prev) => [newReview, ...prev]);
                    setShowReviewForm(false);
                  }}
                  onCancel={() => setShowReviewForm(false)}
                />
              )}
            </div>
          )}
        </div>
      </div>


      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="flex flex-col gap-8 border-t border-outline dark:border-white/10 pt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-medium text-foreground dark:text-foreground">
              Related Products
            </h2>
            <Link
              href="/shop"
              className="text-primary font-bold text-sm hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p, idx) => (
              <ProductCard
                key={idx}
                id={p.id}
                slug={p.slug ?? undefined}
                name={p.title}
                price={p.price}
                image={p.images[0] || "/images/placeholder-product.jpg"}
                images={
                  p.images.length > 0
                    ? p.images
                    : ["/images/placeholder-product.jpg"]
                }
                description={p.description}
                category={p.category?.title || "Uncategorized"}
                rating={
                  p.reviews?.length > 0
                    ? p.reviews.reduce((acc: number, r: { rating: number }) => acc + r.rating, 0) / p.reviews.length
                    : 0
                }
                reviews={p.reviews?.length ?? 0}
                quantity={p.quantity}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
