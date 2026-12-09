import { useEffect, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Heart,
  Lock,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { api } from "../api/client";
import GoldDust from "../components/GoldDust";
import ProductCard from "../components/ProductCard";
import type { Product, ProductList } from "../types";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Secure sign-in",
    text: "Continue with Google, or sign up with your email and confirm with a 6-digit code.",
  },
  {
    icon: Heart,
    title: "Cart and wishlist that remember you",
    text: "Everything you save is stored in your account, so it is there on your next visit.",
  },
  {
    icon: PackageCheck,
    title: "Honest stock",
    text: "Stock is checked at checkout, so you never pay for something that is sold out.",
  },
  {
    icon: Lock,
    title: "Safe online payment",
    text: "Pay with Stripe. Your card details never touch our server.",
  },
];

const STEPS = [
  {
    icon: Search,
    title: "Browse",
    text: "Explore products, search by name, and filter by category. You do not need an account to look around.",
    tip: "Tip: sort by price on the Products page to find a bargain fast.",
  },
  {
    icon: ShieldCheck,
    title: "Sign in",
    text: "Sign in with Google, or create an account with your email. Email accounts confirm each login with a 6-digit code.",
    tip: "Used Google and email with the same address? Both open the same account.",
  },
  {
    icon: PackageCheck,
    title: "Order",
    text: "Add items to your cart, check out and pay online. Your items are set aside as soon as the order is placed.",
    tip: "Changed your mind? Unpaid orders can be cancelled.",
  },
];

// A card with a gold spotlight that follows the mouse (the effect lives in index.css)
function GlowCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`glow-card rounded-2xl border border-gold/40 bg-white p-5 ${className}`}
    >
      <div className="relative">{children}</div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [featured, setFeatured] = useState<Product[]>([]);

  useEffect(() => {
    api<ProductList>("/products?limit=4&sort=newest")
      .then((result) => setFeatured(result.products))
      .catch(() => setFeatured([]));
  }, []);

  const scrollToLearnMore = () => {
    document.getElementById("learn-more")?.scrollIntoView({ behavior: "smooth" });
  };

  const step = STEPS[activeStep];
  const StepIcon = step.icon;

  return (
    <div>
      {/* Hero: black, with gold dust that reacts to the mouse */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-ink px-6 py-16 text-center sm:py-24">
        <GoldDust />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(600px circle at 15% 0%, rgba(245,185,66,0.28), transparent 60%), radial-gradient(500px circle at 90% 100%, rgba(245,185,66,0.18), transparent 60%)",
          }}
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 px-4 py-1 text-xs font-medium text-gold">
            <Sparkles size={14} />
            Move your mouse over the dust
          </span>
          <h1 className="mt-5 text-4xl font-bold text-white sm:text-6xl">
            Welcome to <span className="text-gold-gradient">BajarX</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-white/70">
            Discover great products at great prices. Browse freely, then sign in with Google or
            your email when you are ready to buy.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate("/products")}
              className="bg-gold-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-ink shadow-glow transition hover:brightness-110"
            >
              <ShoppingCart size={18} />
              Shop now
            </button>
            <button
              onClick={scrollToLearnMore}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-gold px-6 py-3 text-sm font-semibold text-gold transition hover:bg-gold/10"
            >
              <BookOpen size={18} />
              Learn more
            </button>
          </div>
        </div>
      </section>

      {/* Learn more */}
      <section id="learn-more" className="scroll-mt-20 py-14">
        <h2 className="text-2xl font-bold">
          Why shop at <span className="text-gold-dark">BajarX</span>
        </h2>
        <p className="mt-1 text-gray-600">Hover over a card to see it glow.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <GlowCard key={feature.title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-gold shadow-glow">
                  <Icon size={20} />
                </div>
                <h3 className="mt-3 font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{feature.text}</p>
              </GlowCard>
            );
          })}
        </div>
      </section>

      {/* How it works: click a step */}
      <section className="pb-14">
        <h2 className="text-2xl font-bold">How it works</h2>
        <p className="mt-1 text-gray-600">Click a step to read more.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-[240px_1fr]">
          <div className="flex gap-2 md:flex-col">
            {STEPS.map((item, index) => (
              <button
                key={item.title}
                onClick={() => setActiveStep(index)}
                className={`flex-1 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition md:flex-none ${
                  index === activeStep
                    ? "border-ink bg-ink text-gold shadow-glow"
                    : "border-gold/40 bg-white text-gray-800 hover:bg-amber-50"
                }`}
              >
                {index + 1}. {item.title}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-ink p-6 text-white shadow-glow">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <StepIcon size={22} />
              </span>
              <h3 className="text-xl font-semibold text-gold">{step.title}</h3>
            </div>
            <p className="mt-4 text-white/80">{step.text}</p>
            <p className="mt-4 rounded-lg border border-gold/30 bg-white/5 px-3 py-2 text-sm text-gold-light">
              {step.tip}
            </p>
          </div>
        </div>
      </section>

      {/* Latest products */}
      {featured.length > 0 && (
        <section className="pb-14">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold">Fresh arrivals</h2>
            <Link to="/products" className="text-sm font-medium text-gold-dark hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Final call to action */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-ink px-6 py-12 text-center">
        <GoldDust />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Ready to find something you <span className="text-gold-gradient">love</span>?
          </h2>
          <button
            onClick={() => navigate("/products")}
            className="bg-gold-gradient mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-ink shadow-glow transition hover:brightness-110"
          >
            <ShoppingCart size={18} />
            Start shopping
          </button>
        </div>
      </section>
    </div>
  );
}