import { useNavigate } from "react-router-dom";
import { BookOpen, ShoppingCart } from "lucide-react";
import Button from "../components/Button";

const STEPS = [
  {
    title: "1. Browse",
    text: "Explore products, search, and filter by category. No account needed.",
  },
  {
    title: "2. Sign in",
    text: "Use your Google account when you want to add to cart, save to your wishlist, or check out.",
  },
  {
    title: "3. Order",
    text: "Place your order and follow it from your order history.",
  },
];

export default function HomePage() {
  const navigate = useNavigate();

  const scrollToHowItWorks = () => {
    document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      <section className="py-10">
        <h1 className="text-4xl font-bold">Welcome to BajarX</h1>
        <p className="mt-3 max-w-xl text-gray-600">
          Discover great products at great prices. Browse freely, and sign in with Google
          when you are ready to buy.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button icon={<ShoppingCart size={18} />} onClick={() => navigate("/products")}>
            Shop now
          </Button>
          <Button
            variant="outline"
            icon={<BookOpen size={18} />}
            onClick={scrollToHowItWorks}
          >
            Learn more
          </Button>
        </div>
      </section>

      <section id="how-it-works" className="py-10">
        <h2 className="text-2xl font-bold">How it works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.title} className="rounded-2xl border border-gold/40 p-5">
              <h3 className="font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{step.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}