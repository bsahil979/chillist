export const categories = [
  "Produce",
  "Dairy",
  "Protein",
  "Bakery",
  "Drinks",
  "Other",
];
export const units = ["pcs", "g", "kg", "ml", "L", "packs", "cups"];
export const limits = {
  nameLength: 60,
  minQuantity: 0.001,
  maxQuantity: 99999,
};
export const soonDays = 3;
export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
// ISO date-only strings parse at UTC midnight, so DST never changes the day count.
export function daysLeft(expiry, today = dateKey()) {
  return (Date.parse(expiry) - Date.parse(today)) / 86400000;
}
export function status(days) {
  return days < 0 ? "Expired" : days <= soonDays ? "Use soon" : "Fresh";
}
