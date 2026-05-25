import { createFileRoute } from "@tanstack/react-router";
import { BuyerProfileView } from "@/components/buyer-profile-view";

export const Route = createFileRoute("/merchant/buyers/$buyer")({
  component: MerchantBuyerProfile,
});

function MerchantBuyerProfile() {
  const { buyer } = Route.useParams();
  return (
    <BuyerProfileView
      buyerName={decodeURIComponent(buyer)}
      backHref="/merchant/buyers"
      backLabel="Buyer Profiles"
      arDetailFor="merchant"
    />
  );
}
