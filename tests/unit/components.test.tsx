import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OfferInput } from "@/lib/validation";

vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
const createOffer = vi.hoisted(() => vi.fn());
vi.mock("@/actions/tenant", () => ({ createOffer, updateOffer: vi.fn(), getPosterOffers: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const { Poster } = await import("@/components/posters/templates");
const { OfferForm } = await import("@/components/offers/offer-form");
const { ConfirmDialog } = await import("@/components/ui/dialog");

const offers = Array.from({ length: 4 }, (_, i) => ({
  id: `o${i}`, product_name: `Product ${i}`, product_category: "staples", original_price: 200, offer_price: 150 - i, discount_percent: 25,
  starts_at: "2026-08-14T18:30:00Z", expires_at: "2026-08-17T18:29:59Z", image: i === 0 ? null : "data:image/png;base64,AAAA",
}));
const store = { name: "GreenMart", logo: null, address: "Kakkanad", phone: null };

describe.each(["DAILY_FRESH", "WEEKLY_BLAST", "FESTIVAL_SPECIAL"] as const)("poster %s", (template) => {
  it("shows the store, wording, dates and every offer's prices", () => {
    render(<Poster template={template} offers={offers} store={store} headline="Big savings" message="This week" />);
    expect(screen.getByText("Big savings")).toBeInTheDocument();
    expect(screen.getAllByText("GreenMart").length).toBeGreaterThan(0);
    expect(screen.getByText("Valid 15 Aug to 17 Aug")).toBeInTheDocument();
    offers.forEach((o) => {
      expect(screen.getByText(o.product_name)).toBeInTheDocument();
      expect(screen.getByText(`₹${o.offer_price}`)).toBeInTheDocument();
    });
    expect(screen.getAllByText("₹200")).toHaveLength(4);
    expect(screen.getAllByRole("img")).toHaveLength(3); // the failed image falls back to an icon
  });
  it("renders nothing without offers", () => {
    const { container } = render(<Poster template={template} offers={[]} store={store} headline="x" message="" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("offer form", () => {
  beforeEach(() => createOffer.mockReset());
  const defaults = { product_name: "", description: "", image_path: null, product_category: "", offer_type: "", original_price: "", offer_price: "", badge: "", starts_on: "2026-08-15", expires_on: "2026-08-20", publication_status: "published" } as unknown as OfferInput;
  const setup = () => render(<OfferForm store={{ id: "s", name: "GreenMart", area: "Kakkanad", suspended: false }} defaults={defaults} />);

  it("explains what's missing and doesn't submit", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Publish offer" }));
    expect(await screen.findByText("Enter the product name")).toBeInTheDocument();
    expect(screen.getByText("Choose an offer type")).toBeInTheDocument();
    expect(screen.getByLabelText("Product name", { selector: "input" })).toHaveAttribute("aria-invalid", "true");
    expect(createOffer).not.toHaveBeenCalled();
  });
  it("works out the discount, and submits without a store id", async () => {
    createOffer.mockResolvedValue({ ok: true, data: { id: "1" } });
    setup();
    await userEvent.type(screen.getByLabelText("Product name", { selector: "input" }), "Mango, 1 kg");
    await userEvent.selectOptions(screen.getByLabelText("Offer type"), "DAILY");
    await userEvent.selectOptions(screen.getByLabelText("Product category"), "fruits-vegetables");
    await userEvent.type(screen.getByLabelText("Original price (₹)"), "200");
    await userEvent.type(screen.getByLabelText("Offer price (₹)"), "150");
    expect(screen.getByText("Shoppers save ₹50, which is 25% off.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Publish offer" }));
    await waitFor(() => expect(createOffer).toHaveBeenCalledOnce());
    expect(createOffer.mock.calls[0]![0]).not.toHaveProperty("store_id");
  });
});

describe("confirm dialog", () => {
  it("does nothing on cancel and runs once on confirm", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<ConfirmDialog trigger={<button>Delete</button>} title="Sure?" description="Gone forever." confirmLabel="Yes" onConfirm={onConfirm} />);
    await userEvent.click(screen.getByText("Delete"));
    await userEvent.click(screen.getByText("Cancel"));
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("Delete"));
    await userEvent.click(screen.getByText("Yes"));
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText("Sure?")).not.toBeInTheDocument());
  });
});
