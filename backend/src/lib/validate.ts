export function validateName(name: string): string {
  const normalizedName = (name ?? "").trim();

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    throw new Error("Name must be 2-100 characters");
  }

  return normalizedName;
}
