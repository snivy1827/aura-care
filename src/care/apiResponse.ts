// A static-host fallback may return HTML with status 200 when functions fail.
// Never treat that as a successful save or sign-out.
export async function readApiResponse(response: Response) {
  if (
    !response.headers
      .get("Content-Type")
      ?.toLowerCase()
      .includes("application/json")
  )
    throw new Error("invalid_api_response");
  const value = await response.json().catch(() => {
    throw new Error("invalid_api_response");
  });
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("invalid_api_response");
  if (!response.ok)
    throw new Error(
      typeof value.error === "string" ? value.error : `http_${response.status}`,
    );
  return value;
}
