import { createFileRoute } from "@tanstack/react-router";
import { BuyerProfileView } from "@/components/buyer-profile-view";

export const Route = createFileRoute("/financer/buyers/$buyer")({
  component: FinancerBuyerProfile,
});

function FinancerBuyerProfile() {
  const { buyer } = Route.useParams();
  return (
    <BuyerProfileView
      buyerName={decodeURIComponent(buyer)}
      backHref="/financer/pipeline"
      backLabel="AR Pipeline"
      arDetailFor="financer"
    />
  );
}
