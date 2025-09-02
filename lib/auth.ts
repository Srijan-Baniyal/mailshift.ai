import { auth, clerkClient } from "@clerk/nextjs/server";

export async function getOAuthToken(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not signed in");
  }
  
  const client = await clerkClient();
  const token = await client.users.getUserOauthAccessToken(
    userId,
    "google"
  );
  
  if (!token || !token.data || token.data.length === 0) {
    throw new Error("No Google token found");
  }
  
  return token.data[0].token;
}
