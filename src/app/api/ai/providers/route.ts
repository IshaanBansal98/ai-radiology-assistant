import { createProvider } from "@/lib/ai/provider-factory";

export async function GET() {
  const providers = ["claude", "openai"] as const;

  const statuses = await Promise.all(
    providers.map(async (name) => {
      try {
        const provider = createProvider(name);
        const available = await provider.isAvailable();
        return { name, available };
      } catch {
        return { name, available: false };
      }
    })
  );

  return Response.json({ providers: statuses });
}
