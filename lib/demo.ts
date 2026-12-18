/** On the public demo, staff accounts can make decisions but cannot add, change or delete content. */
export const isDemo = () => process.env.DEMO_MODE === "true";

export const DEMO_ACCOUNTS = ["admin@pawsible.com", "mod@pawsible.com", "alice@example.com"];

/** a••••@example.com. Used so demo staff never see real people's addresses. */
export function maskEmail(email: string) {
  if (!isDemo() || DEMO_ACCOUNTS.includes(email) || email.endsWith("@example.com")) return email;
  const [local, domain] = email.split("@");
  return `${local.slice(0, 1)}••••@${domain ?? ""}`;
}
