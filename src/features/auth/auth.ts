
export const validateUser = (
  email: string,
  password: string
): boolean => {
  const credentials: Record<string, string> = {
    "maya@crystal.com": "manager123",
    "arjun@crystal.com": "employee123",
    "sara@crystal.com": "employee123",
    "leo@crystal.com": "employee123",
  };

  return credentials[email.trim().toLowerCase()] === password;
};
