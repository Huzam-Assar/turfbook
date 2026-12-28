// Member 1: validation rules shared by the browser AND the server.
// The browser check is for convenience; the server check is the one that protects data.
// Each function returns an error message, or "" when the value is fine.

export function nameError(name: string) {
  const v = name.trim();
  if (v.length < 3 || v.length > 50) return "Name must be 3 to 50 characters";
  if (!/^[A-Za-z]+(?:[ .'-]+[A-Za-z]+)*\.?$/.test(v)) return "Name can contain letters and spaces only";
  return "";
}

export function emailError(email: string) {
  const v = email.trim();
  if (v.length > 100 || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v)) {
    return "Enter a valid email, such as ali@gmail.com";
  }
  return "";
}

/** Pakistani mobile number: 11 digits starting with 03. */
export function phoneError(phone: string) {
  return /^03\d{9}$/.test(phone) ? "" : "Enter 11 digits starting with 03, such as 03001234567";
}

export const passwordChecks = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "A capital and a small letter", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "No spaces", test: (p: string) => p.length > 0 && !/\s/.test(p) },
];

export function passwordError(password: string) {
  if (password.length > 72) return "Password is too long";
  const failed = passwordChecks.find((c) => !c.test(password));
  return failed ? `Password needs: ${failed.label.toLowerCase()}` : "";
}
